"""Live GitHub REST API sync service with SQLite TTL cache & authentic baseline fallback."""

from __future__ import annotations

import base64
import binascii
import datetime as dt
import json
import re
from asyncio import gather
from collections import Counter
from html.parser import HTMLParser

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.config import settings
from backend.database import Certification, GithubCache, PortfolioProfile, Project, TimelineItem, utc_now
from backend.schemas import (
    BreakdownEntry,
    GithubActivityOut,
    GithubContributionDayOut,
    GithubProfileOut,
    StatsOut,
)


def _parse_utc(dt_value: dt.datetime) -> dt.datetime:
    if dt_value.tzinfo is None:
        return dt_value.replace(tzinfo=dt.timezone.utc)
    return dt_value


def _github_cache_is_fresh(synced_at: str) -> bool:
    try:
        timestamp = dt.datetime.fromisoformat(synced_at.replace("Z", "+00:00"))
    except ValueError:
        return False

    age_seconds = (utc_now() - _parse_utc(timestamp)).total_seconds()
    return 0 <= age_seconds < settings.github_cache_ttl_seconds


class _GithubContributionParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.total_parts: list[str] = []
        self.days: list[dict[str, str | int]] = []
        self._days_by_id: dict[str, dict[str, str | int]] = {}
        self._capturing_total = False
        self._tooltip_day: dict[str, str | int] | None = None
        self._tooltip_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag == "h2" and attributes.get("id") == "js-contribution-activity-description":
            self._capturing_total = True
        elif tag == "td" and "ContributionCalendar-day" in attributes.get("class", "").split():
            date = attributes.get("data-date")
            try:
                level = int(attributes.get("data-level", "0") or "0")
            except ValueError:
                return
            if not date:
                return
            day: dict[str, str | int] = {
                "date": date,
                "count": 0,
                "level": max(0, min(level, 4)),
            }
            self.days.append(day)
            day_id = attributes.get("id")
            if day_id:
                self._days_by_id[day_id] = day
        elif tag == "tool-tip":
            self._tooltip_day = self._days_by_id.get(attributes.get("for", ""))
            self._tooltip_parts = []

    def handle_data(self, data: str) -> None:
        if self._capturing_total:
            self.total_parts.append(data)
        if self._tooltip_day is not None:
            self._tooltip_parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "h2" and self._capturing_total:
            self._capturing_total = False
        elif tag == "tool-tip" and self._tooltip_day is not None:
            match = re.search(r"([\d,]+)\s+contributions?", " ".join(self._tooltip_parts))
            if match:
                self._tooltip_day["count"] = int(match.group(1).replace(",", ""))
            self._tooltip_day = None


def _parse_github_contributions(document: str) -> dict[str, object] | None:
    parser = _GithubContributionParser()
    parser.feed(document)
    total_match = re.search(
        r"([\d,]+)\s+contributions?\s+in the last year",
        " ".join(parser.total_parts),
        re.IGNORECASE,
    )
    if not total_match or not parser.days:
        return None
    parser.days.sort(key=lambda day: str(day["date"]))
    return {
        "total": int(total_match.group(1).replace(",", "")),
        "days": parser.days,
    }


async def _fetch_github_contributions(
    client: httpx.AsyncClient, username: str
) -> dict[str, object] | None:
    try:
        response = await client.get(
            f"https://github.com/users/{username}/contributions",
            follow_redirects=True,
        )
    except httpx.HTTPError:
        return None
    if response.status_code != 200:
        return None
    return _parse_github_contributions(response.text)


def _extract_repo_name(repo_url: str) -> str:
    return repo_url.rstrip("/").split("/")[-1].lower()


def _optional_text(payload: dict, key: str) -> str | None:
    value = payload.get(key)
    return value if isinstance(value, str) and value else None


def _optional_count(payload: dict, key: str) -> int | None:
    value = payload.get(key)
    return (
        value
        if isinstance(value, int) and not isinstance(value, bool) and value >= 0
        else None
    )


def _profile_from_payload(
    user_data: dict, fallback_login: str
) -> GithubProfileOut | None:
    if not user_data:
        return None

    login = _optional_text(user_data, "login") or fallback_login
    return GithubProfileOut(
        login=login,
        name=_optional_text(user_data, "name"),
        avatar_url=_optional_text(user_data, "avatar_url"),
        html_url=_optional_text(user_data, "html_url"),
        bio=_optional_text(user_data, "bio"),
        location=_optional_text(user_data, "location"),
        followers=_optional_count(user_data, "followers"),
        following=_optional_count(user_data, "following"),
        public_repos=_optional_count(user_data, "public_repos"),
        created_at=_optional_text(user_data, "created_at"),
    )


def _decode_profile_readme(readme_data: object) -> str | None:
    if not isinstance(readme_data, dict):
        return None

    content = readme_data.get("content")
    encoding = readme_data.get("encoding")
    if not isinstance(content, str) or not content:
        return None
    if encoding == "utf-8" or encoding == "utf8":
        return content
    if encoding != "base64":
        return None

    try:
        decoded = base64.b64decode("".join(content.split()), validate=True)
        return decoded.decode("utf-8")
    except (binascii.Error, UnicodeDecodeError, ValueError):
        return None


def _summarize_public_events(events_data: object) -> list[GithubActivityOut]:
    if not isinstance(events_data, list):
        return []

    activities: list[GithubActivityOut] = []
    for event in events_data:
        if not isinstance(event, dict):
            continue
        event_type = event.get("type")
        repo_data = event.get("repo")
        payload = event.get("payload")
        if (
            not isinstance(event_type, str)
            or not isinstance(repo_data, dict)
            or not isinstance(payload, dict)
        ):
            continue

        repo_name = repo_data.get("name")
        created_at = event.get("created_at")
        if (
            not isinstance(repo_name, str)
            or "/" not in repo_name
            or not isinstance(created_at, str)
        ):
            continue

        if event_type == "PushEvent":
            commits = payload.get("commits")
            count = payload.get("size")
            if not isinstance(count, int) or count < 1:
                count = len(commits) if isinstance(commits, list) else 0
            action = (
                f"Pushed {count} commit{'s' if count != 1 else ''} to"
                if count
                else "Pushed updates to"
            )
        elif event_type == "WatchEvent":
            action = "Starred"
        elif event_type == "ForkEvent":
            action = "Forked"
        elif event_type == "PullRequestEvent":
            verb = payload.get("action")
            action_verb = verb.capitalize() if isinstance(verb, str) else "Updated"
            action = f"{action_verb} a pull request in"
        elif event_type == "PullRequestReviewEvent":
            action = "Reviewed a pull request in"
        elif event_type == "IssuesEvent":
            verb = payload.get("action")
            action_verb = verb.capitalize() if isinstance(verb, str) else "Updated"
            action = f"{action_verb} an issue in"
        elif event_type == "CreateEvent":
            ref_type = payload.get("ref_type")
            action = f"Created a {ref_type if isinstance(ref_type, str) else 'resource'} in"
        elif event_type == "ReleaseEvent":
            action = "Published a release in"
        else:
            continue

        event_id = event.get("id")
        activities.append(
            GithubActivityOut(
                id=(
                    str(event_id)
                    if event_id is not None
                    else f"{event_type}-{repo_name}-{created_at}"
                ),
                event_type=event_type,
                action=action,
                repo=repo_name,
                url=f"https://github.com/{repo_name}",
                created_at=created_at,
            )
        )
        if len(activities) == 6:
            break

    return activities


def _baseline_stats(db: Session, profile: PortfolioProfile) -> StatsOut:
    visible_certs = list(db.scalars(select(Certification).where(Certification.is_visible == 1)))
    visible_projects = list(db.scalars(select(Project).where(Project.is_visible == 1)))
    work_items = list(
        db.scalars(
            select(TimelineItem).where(
                TimelineItem.is_visible == 1, TimelineItem.item_type == "work"
            )
        )
    )
    internships_count = max(profile.baseline_internships, len(work_items))
    return StatsOut(
        commits=profile.baseline_commits,
        repos=profile.baseline_repos,
        certificates=len(visible_certs),
        projects=len(visible_projects),
        internships=internships_count,
        github_live=False,
        github_profile=None,
        github_profile_readme=None,
        github_followers=None,
        github_stars_total=None,
        github_languages=[],
        github_recent_repos=[],
        github_recent_events=[],
        github_contributions_total=None,
        github_contributions=[],
        synced_at=None,
    )


def _apply_cached_github_payload(
    db: Session,
    profile: PortfolioProfile,
    payload: dict,
    synced_at: str,
) -> StatsOut:
    base = _baseline_stats(db, profile)
    user_data = payload.get("user") or {}
    repos_data = payload.get("repos") or []
    events_data = payload.get("events") or []
    readme_data = payload.get("readme")
    github_profile = _profile_from_payload(user_data, profile.github_username)
    github_readme = (
        readme_data
        if isinstance(readme_data, str) and readme_data.strip()
        else None
    )
    contribution_total = payload.get("contribution_total")
    if (
        not isinstance(contribution_total, int)
        or isinstance(contribution_total, bool)
        or contribution_total < 0
    ):
        contribution_total = None
    contribution_days = payload.get("contributions")
    if not isinstance(contribution_days, list):
        contribution_days = []

    public_repos = github_profile.public_repos if github_profile else None
    repos_count = public_repos if public_repos is not None else base.repos
    language_counter: Counter[str] = Counter()
    total_stars = 0
    recent_repos: list[dict] = []
    repo_lookup: dict[str, dict] = {}

    for repo in repos_data:
        if not isinstance(repo, dict):
            continue
        repo_name = str(repo.get("name", ""))
        repo_lookup[repo_name.lower()] = repo
        stars = int(repo.get("stargazers_count", 0) or 0)
        total_stars += stars
        lang = repo.get("language")
        if lang:
            language_counter[str(lang)] += 1
        if len(recent_repos) < 6 and not repo.get("fork"):
            recent_repos.append(
                {
                    "name": repo_name,
                    "url": repo.get("html_url"),
                    "description": repo.get("description") or "",
                    "language": lang,
                    "stars": stars,
                    "forks": int(repo.get("forks_count", 0) or 0),
                    "pushed_at": repo.get("pushed_at"),
                }
            )

    # Sync cached star/fork/language attributes into matching Portfolio Project rows
    if repo_lookup:
        for proj in db.scalars(select(Project)):
            matched = repo_lookup.get(_extract_repo_name(proj.repo))
            if matched:
                proj.stars_cached = int(matched.get("stargazers_count", 0) or 0)
                proj.forks_cached = int(matched.get("forks_count", 0) or 0)
                proj.language_cached = matched.get("language")
                proj.pushed_at_cached = matched.get("pushed_at")
        db.commit()

    lang_breakdown = [
        BreakdownEntry(label=lang, count=count, items=[])
        for lang, count in language_counter.most_common(8)
    ]

    return StatsOut(
        commits=base.commits,
        repos=repos_count,
        certificates=base.certificates,
        projects=base.projects,
        internships=base.internships,
        github_live=bool(user_data) and _github_cache_is_fresh(synced_at),
        github_profile=github_profile,
        github_profile_readme=github_readme,
        github_followers=github_profile.followers if github_profile else None,
        github_stars_total=total_stars if repos_data else None,
        github_languages=lang_breakdown,
        github_recent_repos=recent_repos,
        github_recent_events=_summarize_public_events(events_data),
        github_contributions_total=contribution_total,
        github_contributions=contribution_days,
        synced_at=synced_at,
    )


async def get_live_stats(db: Session, force_refresh: bool = False) -> StatsOut:
    """Fetch live GitHub profile + repos with SQLite caching and offline fallback."""
    profile = db.scalar(select(PortfolioProfile).where(PortfolioProfile.id == 1))
    if profile is None:
        raise RuntimeError("Portfolio profile missing")

    username = profile.github_username
    cached = db.get(GithubCache, username)
    now = utc_now()

    if cached and not force_refresh:
        age = (now - _parse_utc(cached.fetched_at)).total_seconds()
        if age < settings.github_cache_ttl_seconds:
            try:
                payload = json.loads(cached.payload_json)
                if "readme" in payload and "contributions" in payload:
                    return _apply_cached_github_payload(
                        db, profile, payload, _parse_utc(cached.fetched_at).isoformat()
                    )
            except json.JSONDecodeError:
                pass

    headers = {
        "User-Agent": "Arnav-Dynamic-Portfolio/2.0",
        "Accept": "application/vnd.github+json",
    }
    if settings.github_token:
        headers["Authorization"] = f"Bearer {settings.github_token}"

    try:
        async with httpx.AsyncClient(timeout=4.0, headers=headers) as client:
            user_resp, contribution_data = await gather(
                client.get(f"https://api.github.com/users/{username}"),
                _fetch_github_contributions(client, username),
            )
            if user_resp.status_code == 200:
                user_json = user_resp.json()
                repos_resp, events_resp, readme_resp = await gather(
                    client.get(
                        f"https://api.github.com/users/{username}/repos",
                        params={"sort": "updated", "per_page": 30},
                    ),
                    client.get(
                        f"https://api.github.com/users/{username}/events/public",
                        params={"per_page": 20},
                    ),
                    client.get(
                        f"https://api.github.com/repos/{username}/{username}/readme"
                    ),
                )
                repos_json = repos_resp.json() if repos_resp.status_code == 200 else []
                events_json = events_resp.json() if events_resp.status_code == 200 else []
                readme_json = readme_resp.json() if readme_resp.status_code == 200 else None
                payload = {
                    "user": user_json,
                    "repos": repos_json,
                    "events": events_json,
                    "readme": _decode_profile_readme(readme_json),
                    "contribution_total": (
                        contribution_data["total"] if contribution_data else None
                    ),
                    "contributions": contribution_data["days"] if contribution_data else [],
                }
                encoded = json.dumps(payload)
                if cached:
                    cached.payload_json = encoded
                    cached.fetched_at = now
                else:
                    db.add(GithubCache(username=username, payload_json=encoded, fetched_at=now))
                db.commit()
                return _apply_cached_github_payload(db, profile, payload, now.isoformat())
            if contribution_data:
                if cached:
                    try:
                        cached_payload = json.loads(cached.payload_json)
                        cached_stats = _apply_cached_github_payload(
                            db,
                            profile,
                            cached_payload,
                            _parse_utc(cached.fetched_at).isoformat(),
                        )
                    except json.JSONDecodeError:
                        cached_stats = _baseline_stats(db, profile)
                else:
                    cached_stats = _baseline_stats(db, profile)
                cached_stats.github_contributions_total = contribution_data["total"]
                cached_stats.github_contributions = [
                    GithubContributionDayOut.model_validate(day)
                    for day in contribution_data["days"]
                    if isinstance(day, dict)
                ]
                return cached_stats
    except Exception:
        # Network unavailable or timed out: serve last cached payload if present, else exact baseline
        if cached:
            try:
                payload = json.loads(cached.payload_json)
                return _apply_cached_github_payload(
                    db, profile, payload, _parse_utc(cached.fetched_at).isoformat()
                )
            except json.JSONDecodeError:
                pass

    return _baseline_stats(db, profile)
