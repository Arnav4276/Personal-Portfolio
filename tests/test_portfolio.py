"""Automated verification suite ensuring data integrity and full dynamic functionality."""

from __future__ import annotations

import base64
import datetime as dt
import json
import os
import smtplib
import tempfile
from pathlib import Path

_TEST_DB_DIR = tempfile.mkdtemp(prefix="arnav_portfolio_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{(Path(_TEST_DB_DIR) / 'test_portfolio.db').as_posix()}"

import pytest
from sqlalchemy import create_engine, inspect, select, text
from fastapi.testclient import TestClient

from backend.config import FRONTEND_DIST_DIR, SEED_FILE, Settings, settings
from backend.database import (
    Certification,
    SessionLocal,
    TimelineItem,
    ensure_initialized,
    init_db,
    seed_db,
)
import backend.main as backend_main
from backend.main import app
from backend.services import github_service, quasar_service


@pytest.fixture(autouse=True)
def reset_clean_seed():
    ensure_initialized()
    with SessionLocal() as db:
        seed_db(db, force_reset=True)
    yield


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def test_verified_portfolio_facts_preserved(client: TestClient):
    seed = json.loads(Path(SEED_FILE).read_text(encoding="utf-8"))
    frontend_fallback = json.loads(
        (Path(SEED_FILE).parent.parent / "frontend" / "src" / "data" / "fallbackSeed.json").read_text(
            encoding="utf-8"
        )
    )
    assert frontend_fallback == seed

    resp = client.get("/api/portfolio")
    assert resp.status_code == 200
    body = resp.json()

    # Personal facts
    for field in ("name", "email", "github", "linkedin", "github_username", "location", "intro"):
        assert body["personal"][field] == seed["personal"][field]
    assert body["personal"]["typing_phrases"] == seed["personal"]["typing_phrases"]
    assert body["personal"]["internships_summary"] == seed["personal"]["internships_summary"]

    # Exact counts & entries
    assert [s["name"] for s in body["skills"]] == [s["name"] for s in seed["skills"]]
    assert len(body["skills"]) == 17

    assert [(c["title"], c["issuer"], c["link"]) for c in body["certifications"]] == [
        (c["title"], c["issuer"], c["link"]) for c in seed["certifications"]
    ]
    assert len(body["certifications"]) == 15

    assert [(p["name"], p["desc"], p["repo"]) for p in body["projects"]] == [
        (p["name"], p["desc"], p["repo"]) for p in seed["projects"]
    ]
    assert len(body["projects"]) == 8
    projects_by_slug = {project["slug"]: project for project in body["projects"]}
    assert projects_by_slug["ai-portfolio-generator"]["live_url"] == (
        "https://ai-portfolio-generator-six-chi.vercel.app/"
    )
    assert projects_by_slug["devsecops-alert-noise-reduction"]["live_url"] == (
        "https://miniproject22-27521.firebaseapp.com/"
    )

    assert [(t["year"], t["title"], t["subtitle"], t["type"]) for t in body["timeline"]] == [
        (t["year"], t["title"], t["subtitle"], t["type"]) for t in seed["timeline"]
    ]
    assert len(body["timeline"]) == 6
    assert all(t["type"] in ("edu", "work") for t in body["timeline"])

    work_items = {t["subtitle"]: t["year"] for t in body["timeline"] if t["type"] == "work"}
    assert work_items["Decode Labs"] == "06/2026 - 07/2026 (2 Months)"
    assert work_items["Pinnacle Labs"] == "06/2026 - 07/2026 (2 Months)"
    assert work_items["SkillCred"] == "07/2026 - 09/2026 (3 Months)"

    # Infographics strictly sum to exact item counts
    assert sum(d["count"] for d in body["infographics"]["skill_domains"]) == 17
    assert sum(d["count"] for d in body["infographics"]["certification_issuers"]) == 15
    assert sum(d["count"] for d in body["infographics"]["timeline_breakdown"]) == 6
    assert sum(d["count"] for d in body["infographics"]["project_domains"]) == 8


def test_existing_database_appends_missing_seed_certifications():
    seed = json.loads(Path(SEED_FILE).read_text(encoding="utf-8"))
    added_certifications = {
        (cert["title"], cert["issuer"]) for cert in seed["certifications"][9:]
    }
    added_titles = {title for title, _issuer in added_certifications}

    with SessionLocal() as db:
        db.query(Certification).filter(Certification.title.in_(added_titles)).delete(
            synchronize_session=False
        )
        seed_db(db)
        seed_db(db)
        certs = list(db.scalars(select(Certification)))

    assert len(certs) == 15
    assert added_certifications <= {(cert.title, cert.issuer) for cert in certs}


def test_existing_database_renames_high_schooling_to_intermediate(client: TestClient):
    with SessionLocal() as db:
        db.query(TimelineItem).filter(
            TimelineItem.title == "Intermediate Schooling"
        ).update({TimelineItem.title: "High Schooling"}, synchronize_session=False)
        seed_db(db)

    timeline = client.get("/api/portfolio").json()["timeline"]
    assert any(item["title"] == "Intermediate Schooling" for item in timeline)
    assert not any(item["title"] == "High Schooling" for item in timeline)


def test_dynamic_portfolio_search_filter(client: TestClient):
    resp = client.get("/api/portfolio", params={"q": "QUASAR"})
    assert resp.status_code == 200
    data = resp.json()
    assert any("QUASAR" in p["name"] for p in data["projects"])


def test_stats_and_assets_served(client: TestClient):
    stats_resp = client.get("/api/stats")
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["certificates"] == 15
    assert stats["projects"] == 8
    assert stats["internships"] >= 3
    assert stats["repos"] >= 1
    assert stats["commits"] >= 1
    assert "github_profile" in stats
    assert "github_profile_readme" in stats
    assert "github_contributions_total" in stats
    assert isinstance(stats["github_contributions"], list)
    assert isinstance(stats["github_recent_events"], list)
    if stats["github_profile"] is not None:
        assert stats["github_profile"]["login"]

    resume_resp = client.get("/download/resume")
    assert resume_resp.status_code == 200
    assert resume_resp.headers["content-type"].startswith("image/png")

    profile_resp = client.get("/static/profile.png")
    assert profile_resp.status_code == 200

    root_resp = client.get("/")
    assert root_resp.status_code == 200
    if (FRONTEND_DIST_DIR / "index.html").exists():
        assert '<div id="root"></div>' in root_resp.text


def test_github_public_profile_and_activity_mapping():
    profile = github_service._profile_from_payload(
        {
            "login": "arnav",
            "name": "Arnav",
            "avatar_url": "https://avatars.githubusercontent.com/u/1",
            "followers": 12,
            "following": 8,
            "public_repos": 5,
        },
        "fallback",
    )
    assert profile is not None
    assert profile.login == "arnav"
    assert profile.following == 8
    assert profile.public_repos == 5

    activities = github_service._summarize_public_events(
        [
            {
                "id": 123,
                "type": "PushEvent",
                "repo": {"name": "arnav/sample"},
                "payload": {"size": 2},
                "created_at": "2026-01-02T03:04:05Z",
            },
            {
                "id": "ignored",
                "type": "DeleteEvent",
                "repo": {"name": "arnav/sample"},
                "payload": {},
                "created_at": "2026-01-02T03:04:05Z",
            },
            {"type": "WatchEvent", "repo": {"name": "invalid"}},
        ]
    )
    assert len(activities) == 1
    assert activities[0].id == "123"
    assert activities[0].action == "Pushed 2 commits to"
    assert activities[0].url == "https://github.com/arnav/sample"


def test_github_cache_freshness_uses_sync_timestamp(monkeypatch: pytest.MonkeyPatch):
    now = dt.datetime(2026, 12, 27, 3, 40, tzinfo=dt.timezone.utc)
    monkeypatch.setattr(github_service, "utc_now", lambda: now)
    monkeypatch.setattr(github_service.settings, "github_cache_ttl_seconds", 900)

    assert github_service._github_cache_is_fresh("2026-12-27T03:30:00+00:00")
    assert not github_service._github_cache_is_fresh("2026-12-26T23:59:00+00:00")
    assert not github_service._github_cache_is_fresh("not-a-timestamp")


def test_github_contribution_graph_extracts_total_and_daily_counts():
    document = """
      <h2 id="js-contribution-activity-description">
        474 contributions in the last year
      </h2>
      <td id="contribution-day-0" class="ContributionCalendar-day"
          data-date="2026-01-01" data-level="0"></td>
      <tool-tip for="contribution-day-0">No contributions on January 1st.</tool-tip>
      <td id="contribution-day-1" class="ContributionCalendar-day"
          data-date="2026-01-02" data-level="2"></td>
      <tool-tip for="contribution-day-1">3 contributions on January 2nd.</tool-tip>
    """

    graph = github_service._parse_github_contributions(document)

    assert graph is not None
    assert graph["total"] == 474
    assert graph["days"] == [
        {"date": "2026-01-01", "count": 0, "level": 0},
        {"date": "2026-01-02", "count": 3, "level": 2},
    ]


def test_github_profile_readme_decodes_github_api_content():
    markdown = "# Arnav\n\nData engineer — ML enthusiast."
    encoded = base64.b64encode(markdown.encode("utf-8")).decode("ascii")
    assert github_service._decode_profile_readme(
        {"encoding": "base64", "content": encoded}
    ) == markdown
    assert github_service._decode_profile_readme(
        {"encoding": "base64", "content": "not base64"}
    ) is None


def test_init_db_adds_live_url_to_existing_project_table():
    legacy_engine = create_engine("sqlite://")
    with legacy_engine.begin() as connection:
        connection.execute(
            text(
                """
                CREATE TABLE projects (
                    id INTEGER PRIMARY KEY,
                    slug VARCHAR(120) NOT NULL UNIQUE,
                    name VARCHAR(180) NOT NULL,
                    description TEXT NOT NULL,
                    repo VARCHAR(500) NOT NULL,
                    domain VARCHAR(120) NOT NULL,
                    tags_json TEXT NOT NULL DEFAULT '[]',
                    clicks_count INTEGER NOT NULL DEFAULT 0,
                    stars_cached INTEGER,
                    forks_cached INTEGER,
                    language_cached VARCHAR(80),
                    pushed_at_cached VARCHAR(80),
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    is_visible INTEGER NOT NULL DEFAULT 1
                )
                """
            )
        )

    init_db(legacy_engine)

    assert "live_url" in {
        column["name"] for column in inspect(legacy_engine).get_columns("projects")
    }
    legacy_engine.dispose()


def test_contact_persistence_json_and_form(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(backend_main, "send_contact_email", lambda _message, _settings: None)
    json_resp = client.post(
        "/api/contact",
        json={
            "name": "Recruiter Alice",
            "email": "alice@example.com",
            "subject": "AI Internship",
            "message": "Interested in discussing your ML projects.",
        },
    )
    assert json_resp.status_code == 200
    payload = json_resp.json()
    assert payload["status"] == "success"
    assert payload["reference_id"].startswith("MSG-")

    form_resp = client.post(
        "/api/contact",
        data={
            "name": "Bob",
            "email": "bob@example.com",
            "message": "Legacy form compatibility check.",
        },
    )
    assert form_resp.status_code == 200
    assert form_resp.json()["status"] == "success"

    bad_resp = client.post("/api/contact", json={"name": "A", "email": "invalid", "message": "hi"})
    assert bad_resp.status_code == 400

    # Honeypot spam check: succeeds silently without polluting DB
    bot_resp = client.post(
        "/api/contact",
        json={
            "name": "Spam Bot",
            "email": "bot@example.com",
            "message": "Buy links now!",
            "website": "http://spam.invalid",
        },
    )
    assert bot_resp.status_code == 200
    assert "reference_id" not in bot_resp.json()


def test_contact_does_not_claim_success_without_smtp(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setattr(settings, "smtp_host", "")
    response = client.post(
        "/api/contact",
        json={
            "name": "Recruiter Alice",
            "email": "alice@example.com",
            "message": "Interested in discussing your ML projects.",
        },
    )
    assert response.status_code == 503
    assert response.json()["status"] == "error"
    assert "SMTP_HOST" in response.json()["message"]
    assert response.json()["reference_id"].startswith("MSG-")


def test_gmail_delivery_rejects_incomplete_app_password(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setattr(settings, "smtp_host", "smtp.gmail.com")
    monkeypatch.setattr(settings, "smtp_username", "sender@gmail.com")
    monkeypatch.setattr(settings, "smtp_password", "12345678901234")
    response = client.post(
        "/api/contact",
        json={
            "name": "Recruiter Alice",
            "email": "alice@example.com",
            "message": "Interested in discussing your ML projects.",
        },
    )
    assert response.status_code == 503
    assert "exactly 16 characters" in response.json()["message"]


def test_contact_explains_smtp_authentication_disconnect(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    def disconnect(_message, _settings):
        raise smtplib.SMTPServerDisconnected("Connection unexpectedly closed")

    monkeypatch.setattr(backend_main, "send_contact_email", disconnect)
    response = client.post(
        "/api/contact",
        json={
            "name": "Recruiter Alice",
            "email": "alice@example.com",
            "message": "Interested in discussing your ML projects.",
        },
    )
    assert response.status_code == 502
    assert "Google App Password" in response.json()["message"]


def test_google_app_password_whitespace_is_removed(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("SMTP_PASSWORD", "abcd efgh ijkl mnop")
    assert Settings().smtp_password == "abcdefghijklmnop"


def test_analytics_and_project_clicks(client: TestClient):
    ev_resp = client.post(
        "/api/analytics/event",
        json={"event_type": "page_view", "target": "/", "session_id": "test-sess-1"},
    )
    assert ev_resp.status_code == 201

    click_resp = client.post("/api/projects/quasar-ai-chatbot/click")
    assert click_resp.status_code == 200
    assert click_resp.json()["clicks_count"] >= 1

    summary = client.get("/api/analytics/summary").json()
    assert summary["page_views"] >= 1
    assert summary["project_clicks"] >= 1


def test_quasar_chat_and_streaming_fallback(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(quasar_service, "_get_genai_client", lambda: None)

    resp = client.post("/api/chat", json={"message": "What certifications does Arnav hold?"})
    assert resp.status_code == 200
    data = resp.json()
    assert "Microsoft Azure (AZ-900)" in data["response"]
    assert data["session_id"]

    stream_resp = client.post(
        "/api/chat/stream",
        json={"message": "Tell me about his projects", "session_id": data["session_id"]},
    )
    assert stream_resp.status_code == 200
    text = stream_resp.text
    assert "QUASAR--The_AI_Chat_Bot" in text

    hist = client.get(f"/api/chat/history/{data['session_id']}").json()
    assert len(hist["messages"]) >= 4


def test_admin_auth_and_cms_lifecycle(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(settings, "admin_password", "test-secret-pass")
    monkeypatch.setattr(settings, "jwt_secret", "test-jwt-secret-signing-key-32bytes")

    unauth = client.get("/api/admin/overview")
    assert unauth.status_code == 401

    login = client.post("/api/admin/login", json={"password": "test-secret-pass"})
    assert login.status_code == 200
    token = login.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    add_skill = client.post(
        "/api/admin/skills",
        headers=headers,
        json={"name": "FastAPI", "category": "Engineering & Core"},
    )
    assert add_skill.status_code == 201
    skill_id = add_skill.json()["id"]

    skills_now = [s["name"] for s in client.get("/api/portfolio").json()["skills"]]
    assert "FastAPI" in skills_now

    del_skill = client.delete(f"/api/admin/skills/{skill_id}", headers=headers)
    assert del_skill.status_code == 200

    reset_resp = client.post("/api/admin/reset-seed", headers=headers)
    assert reset_resp.status_code == 200
    assert len(client.get("/api/portfolio").json()["skills"]) == 17
