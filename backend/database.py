"""SQLAlchemy ORM models, engine setup, and verified seed initialization."""

from __future__ import annotations

import datetime as dt
import json
import threading
from pathlib import Path
from typing import Generator

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    inspect,
    String,
    Text,
    create_engine,
    select,
    text,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker

from backend.config import SEED_FILE, settings


def utc_now() -> dt.datetime:
    """Return timezone-aware UTC timestamp."""
    return dt.datetime.now(dt.timezone.utc)


class Base(DeclarativeBase):
    """Base ORM class."""


class PortfolioProfile(Base):
    __tablename__ = "portfolio_profile"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    headline: Mapped[str] = mapped_column(String(240), nullable=False)
    email: Mapped[str] = mapped_column(String(160), nullable=False)
    github: Mapped[str] = mapped_column(String(255), nullable=False)
    linkedin: Mapped[str] = mapped_column(String(255), nullable=False)
    github_username: Mapped[str] = mapped_column(String(100), nullable=False)
    location: Mapped[str] = mapped_column(String(160), nullable=False)
    intro: Mapped[str] = mapped_column(Text, nullable=False)
    typing_phrases_json: Mapped[str] = mapped_column(Text, nullable=False)
    internships_summary: Mapped[str] = mapped_column(String(255), nullable=False)
    baseline_commits: Mapped[int] = mapped_column(Integer, default=420, nullable=False)
    baseline_repos: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    baseline_internships: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    updated_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    category: Mapped[str] = mapped_column(String(120), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_visible: Mapped[bool] = mapped_column(Integer, default=1, nullable=False)


class Certification(Base):
    __tablename__ = "certifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    issuer: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(120), nullable=False)
    link: Mapped[str] = mapped_column(String(500), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_visible: Mapped[bool] = mapped_column(Integer, default=1, nullable=False)


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    repo: Mapped[str] = mapped_column(String(500), nullable=False)
    live_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    domain: Mapped[str] = mapped_column(String(120), nullable=False)
    tags_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    clicks_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    stars_cached: Mapped[int | None] = mapped_column(Integer, nullable=True)
    forks_cached: Mapped[int | None] = mapped_column(Integer, nullable=True)
    language_cached: Mapped[str | None] = mapped_column(String(80), nullable=True)
    pushed_at_cached: Mapped[str | None] = mapped_column(String(80), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_visible: Mapped[bool] = mapped_column(Integer, default=1, nullable=False)


class TimelineItem(Base):
    __tablename__ = "timeline_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    year_label: Mapped[str] = mapped_column(String(80), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(255), nullable=False)
    item_type: Mapped[str] = mapped_column(String(20), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_visible: Mapped[bool] = mapped_column(Integer, default=1, nullable=False)


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    reference_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(180), nullable=False)
    subject: Mapped[str] = mapped_column(String(180), default="Portfolio Inquiry", nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="unread", nullable=False)
    source_ip: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    target: Mapped[str | None] = mapped_column(String(200), nullable=True)
    metadata_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    session_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    last_active_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    messages: Mapped[list["ChatMessage"]] = relationship(
        back_populates="session", cascade="all, delete-orphan"
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("chat_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    model_used: Mapped[str | None] = mapped_column(String(80), nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    session: Mapped[ChatSession] = relationship(back_populates="messages")


class GithubCache(Base):
    __tablename__ = "github_cache"

    username: Mapped[str] = mapped_column(String(100), primary_key=True)
    payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    fetched_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


def _create_engine(database_url: str):
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    return create_engine(database_url, connect_args=connect_args, future=True)


engine = _create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
_init_lock = threading.Lock()
_initialized_engines: set[str] = set()


def ensure_initialized(target_engine=None) -> None:
    """Thread-safe one-time schema creation & seed initialization."""
    active_engine = target_engine or engine
    key = str(active_engine.url)
    if key in _initialized_engines:
        return
    with _init_lock:
        if key in _initialized_engines:
            return
        init_db(active_engine)
        SessionMaker = sessionmaker(
            bind=active_engine, autoflush=False, autocommit=False, expire_on_commit=False
        )
        with SessionMaker() as db:
            seed_db(db)
        _initialized_engines.add(key)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    ensure_initialized()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def load_seed_payload(seed_path: Path = SEED_FILE) -> dict:
    """Load the verified baseline portfolio seed JSON."""
    with seed_path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def init_db(target_engine=None) -> None:
    """Create tables if they do not exist."""
    active_engine = target_engine or engine
    Base.metadata.create_all(bind=active_engine)
    with active_engine.begin() as connection:
        project_columns = {
            column["name"] for column in inspect(connection).get_columns("projects")
        }
        if "live_url" not in project_columns:
            connection.execute(text("ALTER TABLE projects ADD COLUMN live_url VARCHAR(500)"))


def seed_db(db: Session, force_reset: bool = False, seed_path: Path = SEED_FILE) -> None:
    """Seed portfolio tables from verified canonical JSON if empty or reset requested."""
    payload = load_seed_payload(seed_path)
    existing_profile = db.scalar(select(PortfolioProfile).where(PortfolioProfile.id == 1))

    if existing_profile is not None and not force_reset:
        db.query(TimelineItem).filter(
            TimelineItem.title == "High Schooling",
            TimelineItem.subtitle == "Sunbeam English School Bhagwanpur",
        ).update(
            {TimelineItem.title: "Intermediate Schooling"},
            synchronize_session=False,
        )

        existing_certifications = list(db.scalars(select(Certification)))
        existing_certification_keys = {
            (cert.title, cert.issuer) for cert in existing_certifications
        }
        next_certification_order = max(
            (cert.sort_order for cert in existing_certifications),
            default=-1,
        ) + 1
        for cert in payload.get("certifications", []):
            certification_key = (cert["title"], cert["issuer"])
            if certification_key in existing_certification_keys:
                continue
            db.add(
                Certification(
                    title=cert["title"],
                    issuer=cert["issuer"],
                    category=cert.get("category", "Certification"),
                    link=cert["link"],
                    sort_order=next_certification_order,
                    is_visible=1,
                )
            )
            existing_certification_keys.add(certification_key)
            next_certification_order += 1

        existing_slugs = set(db.scalars(select(Project.slug)))
        for idx, proj in enumerate(payload.get("projects", [])):
            if proj["slug"] in existing_slugs:
                continue
            db.add(
                Project(
                    slug=proj["slug"],
                    name=proj["name"],
                    description=proj["desc"],
                    repo=proj["repo"],
                    live_url=proj.get("live_url"),
                    domain=proj.get("domain", "Engineering"),
                    tags_json=json.dumps(proj.get("tags", [])),
                    sort_order=idx,
                    is_visible=1,
                )
            )
        db.commit()
        return

    if force_reset:
        db.query(TimelineItem).delete()
        db.query(Project).delete()
        db.query(Certification).delete()
        db.query(Skill).delete()
        db.query(PortfolioProfile).delete()
        db.commit()

    personal = payload["personal"]
    baseline = personal.get("baseline_stats", {})
    profile = PortfolioProfile(
        id=1,
        name=personal["name"],
        headline=personal.get("headline", "AI Builder & CS (AI & ML) Undergraduate"),
        email=personal["email"],
        github=personal["github"],
        linkedin=personal["linkedin"],
        github_username=personal["github_username"],
        location=personal["location"],
        intro=personal["intro"],
        typing_phrases_json=json.dumps(personal.get("typing_phrases", [])),
        internships_summary=personal.get(
            "internships_summary",
            "Internships completed at Decode Labs, Pinnacle Labs & SkillCred.",
        ),
        baseline_commits=int(baseline.get("commits", 420)),
        baseline_repos=int(baseline.get("repos", 15)),
        baseline_internships=int(baseline.get("internships", 3)),
        updated_at=utc_now(),
    )
    db.add(profile)

    for idx, skill in enumerate(payload.get("skills", [])):
        db.add(
            Skill(
                name=skill["name"],
                category=skill["category"],
                sort_order=idx,
                is_visible=1,
            )
        )

    for idx, cert in enumerate(payload.get("certifications", [])):
        db.add(
            Certification(
                title=cert["title"],
                issuer=cert["issuer"],
                category=cert.get("category", "Certification"),
                link=cert["link"],
                sort_order=idx,
                is_visible=1,
            )
        )

    for idx, proj in enumerate(payload.get("projects", [])):
        db.add(
            Project(
                slug=proj["slug"],
                name=proj["name"],
                description=proj["desc"],
                repo=proj["repo"],
                live_url=proj.get("live_url"),
                domain=proj.get("domain", "Engineering"),
                tags_json=json.dumps(proj.get("tags", [])),
                sort_order=idx,
                is_visible=1,
            )
        )

    for idx, item in enumerate(payload.get("timeline", [])):
        db.add(
            TimelineItem(
                year_label=item["year"],
                title=item["title"],
                subtitle=item["subtitle"],
                item_type=item["type"],
                sort_order=idx,
                is_visible=1,
            )
        )

    db.commit()
