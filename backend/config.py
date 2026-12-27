"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
STATIC_DIR = BASE_DIR / "static"
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"
SEED_FILE = DATA_DIR / "seed_portfolio.json"

load_dotenv(BASE_DIR / ".env")


def _normalize_database_url(raw_url: str | None) -> str:
    """Ensure SQLAlchemy-compatible database URL (supports Render/Heroku postgres://)."""
    if not raw_url:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{(DATA_DIR / 'portfolio.db').as_posix()}"
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql://", 1)
    return raw_url


class Settings:
    """Runtime settings for the portfolio server."""

    def __init__(self) -> None:
        self.google_api_key: str = os.getenv("GOOGLE_API_KEY", "").strip()
        self.github_token: str = os.getenv("GITHUB_TOKEN", "").strip()
        self.admin_password: str = os.getenv("ADMIN_PASSWORD", "").strip()
        self.jwt_secret: str = os.getenv("JWT_SECRET", "").strip() or (
            f"arnav-portfolio-{self.admin_password}" if self.admin_password else ""
        )
        self.contact_webhook_url: str = os.getenv("CONTACT_WEBHOOK_URL", "").strip()
        self.smtp_host: str = os.getenv("SMTP_HOST", "").strip()
        self.smtp_port: int = int(os.getenv("SMTP_PORT", "587"))
        self.smtp_username: str = os.getenv("SMTP_USERNAME", "").strip()
        self.smtp_password: str = "".join(os.getenv("SMTP_PASSWORD", "").split())
        self.smtp_from_email: str = (
            os.getenv("SMTP_FROM_EMAIL", "").strip() or self.smtp_username
        )
        self.contact_to_email: str = os.getenv(
            "CONTACT_TO_EMAIL", "arnavsinghark4276@gmail.com"
        ).strip()
        self.database_url: str = _normalize_database_url(os.getenv("DATABASE_URL"))
        self.github_cache_ttl_seconds: int = int(os.getenv("GITHUB_CACHE_TTL", "900"))
        self.port: int = int(os.getenv("PORT", "5000"))
        self.debug: bool = os.getenv("FLASK_DEBUG", os.getenv("DEBUG", "false")).lower() in {
            "1",
            "true",
            "yes",
        }
        self.cors_origins: list[str] = [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
            ).split(",")
            if origin.strip()
        ]


settings = Settings()
