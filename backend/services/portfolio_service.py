"""Portfolio data access, verified infographic aggregation, and CMS mutations."""

from __future__ import annotations

import datetime as dt
import json
from collections import defaultdict
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database import (
    AnalyticsEvent,
    Certification,
    ContactMessage,
    PortfolioProfile,
    Project,
    Skill,
    TimelineItem,
    utc_now,
)
from backend.schemas import (
    BreakdownEntry,
    CertificationIn,
    CertificationOut,
    InfographicsOut,
    PersonalInfoOut,
    PortfolioBundleOut,
    ProfileUpdateIn,
    ProjectIn,
    ProjectOut,
    SkillIn,
    SkillOut,
    TimelineItemIn,
    TimelineItemOut,
)


def _safe_json_list(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return [str(x) for x in parsed] if isinstance(parsed, list) else []
    except json.JSONDecodeError:
        return []


def _group_counts(items: list[tuple[str, str]]) -> list[BreakdownEntry]:
    grouped: dict[str, list[str]] = defaultdict(list)
    for label, item_name in items:
        grouped[label].append(item_name)
    entries = [
        BreakdownEntry(label=label, count=len(names), items=names)
        for label, names in grouped.items()
    ]
    entries.sort(key=lambda entry: (-entry.count, entry.label))
    return entries


def get_portfolio_bundle(
    db: Session,
    include_hidden: bool = False,
) -> PortfolioBundleOut:
    """Assemble full dynamic portfolio payload and verified infographic breakdowns."""
    profile = db.scalar(select(PortfolioProfile).where(PortfolioProfile.id == 1))
    if profile is None:
        raise RuntimeError("Portfolio profile has not been initialized.")

    skill_query = select(Skill).order_by(Skill.sort_order.asc(), Skill.id.asc())
    cert_query = select(Certification).order_by(Certification.sort_order.asc(), Certification.id.asc())
    proj_query = select(Project).order_by(Project.sort_order.asc(), Project.id.asc())
    time_query = (
        select(TimelineItem)
        .where(TimelineItem.item_type.in_(("edu", "work")))
        .order_by(TimelineItem.sort_order.asc(), TimelineItem.id.asc())
    )

    if not include_hidden:
        skill_query = skill_query.where(Skill.is_visible == 1)
        cert_query = cert_query.where(Certification.is_visible == 1)
        proj_query = proj_query.where(Project.is_visible == 1)
        time_query = time_query.where(TimelineItem.is_visible == 1)

    skills_rows = list(db.scalars(skill_query))
    cert_rows = list(db.scalars(cert_query))
    proj_rows = list(db.scalars(proj_query))
    time_rows = list(db.scalars(time_query))

    personal = PersonalInfoOut(
        name=profile.name,
        headline=profile.headline,
        email=profile.email,
        github=profile.github,
        linkedin=profile.linkedin,
        github_username=profile.github_username,
        location=profile.location,
        intro=profile.intro,
        typing_phrases=_safe_json_list(profile.typing_phrases_json),
        internships_summary=profile.internships_summary,
    )

    skills = [
        SkillOut(
            id=row.id,
            name=row.name,
            category=row.category,
            sort_order=row.sort_order,
            is_visible=bool(row.is_visible),
        )
        for row in skills_rows
    ]

    certifications = [
        CertificationOut(
            id=row.id,
            title=row.title,
            issuer=row.issuer,
            category=row.category,
            link=row.link,
            sort_order=row.sort_order,
            is_visible=bool(row.is_visible),
        )
        for row in cert_rows
    ]

    projects = [
        ProjectOut(
            id=row.id,
            slug=row.slug,
            name=row.name,
            desc=row.description,
            repo=row.repo,
            live_url=row.live_url,
            domain=row.domain,
            tags=_safe_json_list(row.tags_json),
            clicks_count=row.clicks_count,
            stars=row.stars_cached,
            forks=row.forks_cached,
            language=row.language_cached,
            pushed_at=row.pushed_at_cached,
            sort_order=row.sort_order,
            is_visible=bool(row.is_visible),
        )
        for row in proj_rows
    ]

    timeline = [
        TimelineItemOut(
            id=row.id,
            year=row.year_label,
            title=row.title,
            subtitle=row.subtitle,
            type=row.item_type,  # type: ignore[arg-type]
            sort_order=row.sort_order,
            is_visible=bool(row.is_visible),
        )
        for row in time_rows
    ]

    type_labels = {"edu": "Education", "work": "Internships", "proj": "Projects"}
    infographics = InfographicsOut(
        skill_domains=_group_counts([(s.category, s.name) for s in skills]),
        certification_issuers=_group_counts([(c.issuer, c.title) for c in certifications]),
        certification_categories=_group_counts([(c.category, c.title) for c in certifications]),
        timeline_breakdown=_group_counts(
            [(type_labels.get(t.type, t.type), f"{t.title} ({t.subtitle})") for t in timeline]
        ),
        project_domains=_group_counts([(p.domain, p.name) for p in projects]),
    )

    return PortfolioBundleOut(
        personal=personal,
        skills=skills,
        certifications=certifications,
        projects=projects,
        timeline=timeline,
        infographics=infographics,
        year=dt.datetime.now().year,
    )


def get_context_dictionary(db: Session) -> dict:
    """Return compact JSON-serializable snapshot used to ground QUASAR AI."""
    bundle = get_portfolio_bundle(db, include_hidden=False)
    return {
        "personal": bundle.personal.model_dump(),
        "skills": [s.name for s in bundle.skills],
        "skill_categories": [c.model_dump() for c in bundle.infographics.skill_domains],
        "certifications": [
            {"title": c.title, "issuer": c.issuer, "link": c.link}
            for c in bundle.certifications
        ],
        "projects": [
            {
                "name": p.name,
                "desc": p.desc,
                "repo": p.repo,
                "live_url": p.live_url,
                "domain": p.domain,
                "tags": p.tags,
            }
            for p in bundle.projects
        ],
        "timeline": [
            {"year": t.year, "title": t.title, "subtitle": t.subtitle, "type": t.type}
            for t in bundle.timeline
        ],
    }


def update_profile(db: Session, payload: ProfileUpdateIn) -> PortfolioProfile:
    profile = db.scalar(select(PortfolioProfile).where(PortfolioProfile.id == 1))
    if profile is None:
        raise RuntimeError("Profile row missing")
    profile.headline = payload.headline
    profile.location = payload.location
    profile.intro = payload.intro
    profile.typing_phrases_json = json.dumps(payload.typing_phrases)
    profile.internships_summary = payload.internships_summary
    profile.updated_at = utc_now()
    db.commit()
    db.refresh(profile)
    return profile


def create_skill(db: Session, payload: SkillIn) -> Skill:
    skill = Skill(
        name=payload.name.strip(),
        category=payload.category.strip(),
        sort_order=payload.sort_order,
        is_visible=int(payload.is_visible),
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def delete_skill(db: Session, skill_id: int) -> bool:
    row = db.get(Skill, skill_id)
    if not row:
        return False
    db.delete(row)
    db.commit()
    return True


def create_certification(db: Session, payload: CertificationIn) -> Certification:
    cert = Certification(
        title=payload.title.strip(),
        issuer=payload.issuer.strip(),
        category=payload.category.strip(),
        link=payload.link.strip(),
        sort_order=payload.sort_order,
        is_visible=int(payload.is_visible),
    )
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return cert


def delete_certification(db: Session, cert_id: int) -> bool:
    row = db.get(Certification, cert_id)
    if not row:
        return False
    db.delete(row)
    db.commit()
    return True


def create_project(db: Session, payload: ProjectIn) -> Project:
    proj = Project(
        slug=payload.slug.strip().lower(),
        name=payload.name.strip(),
        description=payload.desc.strip(),
        repo=payload.repo.strip(),
        live_url=payload.live_url.strip() if payload.live_url else None,
        domain=payload.domain.strip(),
        tags_json=json.dumps(payload.tags),
        sort_order=payload.sort_order,
        is_visible=int(payload.is_visible),
    )
    db.add(proj)
    db.commit()
    db.refresh(proj)
    return proj


def delete_project(db: Session, project_id: int) -> bool:
    row = db.get(Project, project_id)
    if not row:
        return False
    db.delete(row)
    db.commit()
    return True


def increment_project_click(db: Session, slug_or_id: str) -> int | None:
    if slug_or_id.isdigit():
        proj = db.get(Project, int(slug_or_id))
    else:
        proj = db.scalar(select(Project).where(Project.slug == slug_or_id))
    if not proj:
        return None
    proj.clicks_count += 1
    db.commit()
    return proj.clicks_count


def create_timeline_item(db: Session, payload: TimelineItemIn) -> TimelineItem:
    item = TimelineItem(
        year_label=payload.year.strip(),
        title=payload.title.strip(),
        subtitle=payload.subtitle.strip(),
        item_type=payload.type,
        sort_order=payload.sort_order,
        is_visible=int(payload.is_visible),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def delete_timeline_item(db: Session, item_id: int) -> bool:
    row = db.get(TimelineItem, item_id)
    if not row:
        return False
    db.delete(row)
    db.commit()
    return True


def get_analytics_summary(db: Session) -> dict:
    """Return dynamic SQL engagement telemetry summary."""
    events = list(db.scalars(select(AnalyticsEvent)))
    counts: dict[str, int] = defaultdict(int)
    targets: dict[str, int] = defaultdict(int)
    sessions: set[str] = set()

    for ev in events:
        counts[ev.event_type] += 1
        if ev.target:
            targets[ev.target] += 1
        if ev.session_id:
            sessions.add(ev.session_id)

    unread_messages = len(
        list(db.scalars(select(ContactMessage).where(ContactMessage.status == "unread")))
    )
    total_messages = len(list(db.scalars(select(ContactMessage))))

    top_targets = sorted(targets.items(), key=lambda x: x[1], reverse=True)[:8]
    return {
        "total_events": len(events),
        "unique_sessions": len(sessions),
        "page_views": counts.get("page_view", 0),
        "resume_downloads": counts.get("resume_download", 0),
        "resume_previews": counts.get("resume_preview", 0),
        "project_clicks": counts.get("project_click", 0),
        "cert_verifications": counts.get("cert_verify", 0),
        "quasar_queries": counts.get("quasar_chat", 0),
        "unread_messages": unread_messages,
        "total_messages": total_messages,
        "event_breakdown": [{"event": k, "count": v} for k, v in sorted(counts.items())],
        "top_targets": [{"target": k, "count": v} for k, v in top_targets],
    }
