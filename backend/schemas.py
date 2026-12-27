"""Pydantic request and response schemas for the dynamic portfolio API."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class PersonalInfoOut(BaseModel):
    name: str
    headline: str
    email: str
    github: str
    linkedin: str
    github_username: str
    location: str
    intro: str
    typing_phrases: list[str]
    internships_summary: str


class SkillOut(BaseModel):
    id: int
    name: str
    category: str
    sort_order: int
    is_visible: bool = True


class SkillIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=120)
    sort_order: int = 0
    is_visible: bool = True


class CertificationOut(BaseModel):
    id: int
    title: str
    issuer: str
    category: str
    link: str
    sort_order: int
    is_visible: bool = True


class CertificationIn(BaseModel):
    title: str = Field(..., min_length=2, max_length=220)
    issuer: str = Field(..., min_length=2, max_length=120)
    category: str = Field(default="Industry Job Simulations", min_length=2, max_length=120)
    link: str = Field(..., min_length=5, max_length=500)
    sort_order: int = 0
    is_visible: bool = True


class ProjectOut(BaseModel):
    id: int
    slug: str
    name: str
    desc: str
    repo: str
    live_url: str | None = None
    domain: str
    tags: list[str]
    clicks_count: int = 0
    stars: int | None = None
    forks: int | None = None
    language: str | None = None
    pushed_at: str | None = None
    sort_order: int = 0
    is_visible: bool = True


class ProjectIn(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120)
    name: str = Field(..., min_length=2, max_length=180)
    desc: str = Field(..., min_length=4, max_length=1000)
    repo: str = Field(..., min_length=5, max_length=500)
    live_url: str | None = Field(default=None, max_length=500)
    domain: str = Field(default="Engineering", min_length=2, max_length=120)
    tags: list[str] = Field(default_factory=list)
    sort_order: int = 0
    is_visible: bool = True


class TimelineItemOut(BaseModel):
    id: int
    year: str
    title: str
    subtitle: str
    type: Literal["edu", "work", "proj"]
    sort_order: int = 0
    is_visible: bool = True


class TimelineItemIn(BaseModel):
    year: str = Field(..., min_length=2, max_length=80)
    title: str = Field(..., min_length=2, max_length=200)
    subtitle: str = Field(..., min_length=2, max_length=255)
    type: Literal["edu", "work", "proj"]
    sort_order: int = 0
    is_visible: bool = True


class ProfileUpdateIn(BaseModel):
    headline: str = Field(..., min_length=2, max_length=240)
    location: str = Field(..., min_length=2, max_length=160)
    intro: str = Field(..., min_length=20, max_length=4000)
    typing_phrases: list[str] = Field(..., min_length=1)
    internships_summary: str = Field(..., min_length=2, max_length=255)


class BreakdownEntry(BaseModel):
    label: str
    count: int
    items: list[str] = Field(default_factory=list)


class InfographicsOut(BaseModel):
    skill_domains: list[BreakdownEntry]
    certification_issuers: list[BreakdownEntry]
    certification_categories: list[BreakdownEntry]
    timeline_breakdown: list[BreakdownEntry]
    project_domains: list[BreakdownEntry]


class GithubProfileOut(BaseModel):
    login: str
    name: str | None = None
    avatar_url: str | None = None
    html_url: str | None = None
    bio: str | None = None
    location: str | None = None
    followers: int | None = None
    following: int | None = None
    public_repos: int | None = None
    created_at: str | None = None


class GithubActivityOut(BaseModel):
    id: str
    event_type: str
    action: str
    repo: str
    url: str
    created_at: str


class GithubContributionDayOut(BaseModel):
    date: str
    count: int
    level: int


class StatsOut(BaseModel):
    commits: int
    repos: int
    certificates: int
    projects: int
    internships: int
    github_live: bool = False
    github_profile: GithubProfileOut | None = None
    github_profile_readme: str | None = None
    github_followers: int | None = None
    github_stars_total: int | None = None
    github_languages: list[BreakdownEntry] = Field(default_factory=list)
    github_recent_repos: list[dict] = Field(default_factory=list)
    github_recent_events: list[GithubActivityOut] = Field(default_factory=list)
    github_contributions_total: int | None = None
    github_contributions: list[GithubContributionDayOut] = Field(default_factory=list)
    synced_at: str | None = None


class PortfolioBundleOut(BaseModel):
    personal: PersonalInfoOut
    skills: list[SkillOut]
    certifications: list[CertificationOut]
    projects: list[ProjectOut]
    timeline: list[TimelineItemOut]
    infographics: InfographicsOut
    year: int


class ContactRequestIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    subject: str = Field(default="Portfolio Inquiry", min_length=1, max_length=180)
    message: str = Field(..., min_length=5, max_length=4000)
    website: str = Field(default="", max_length=200)

    @field_validator("email")
    @classmethod
    def validate_email_shape(cls, value: str) -> str:
        cleaned = value.strip()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address.")
        return cleaned


class ContactOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference_id: str
    name: str
    email: str
    subject: str
    message: str
    status: str
    created_at: str


class AnalyticsEventIn(BaseModel):
    event_type: str = Field(..., min_length=2, max_length=64)
    target: str | None = Field(default=None, max_length=200)
    metadata: dict | None = None
    session_id: str | None = Field(default=None, max_length=64)


class ChatRequestIn(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str | None = Field(default=None, max_length=64)


class AdminLoginIn(BaseModel):
    password: str = Field(..., min_length=1, max_length=200)


class MessageStatusUpdateIn(BaseModel):
    status: Literal["unread", "read", "archived"]
