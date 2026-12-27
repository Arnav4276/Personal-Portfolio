"""JWT authentication helpers for the Owner Dynamic Studio (/admin)."""

from __future__ import annotations

import datetime as dt
import hmac

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.config import settings

bearer_scheme = HTTPBearer(auto_error=False)


def is_admin_configured() -> bool:
    """Return True when an ADMIN_PASSWORD is configured in environment."""
    return bool(settings.admin_password)


def verify_admin_password(candidate: str) -> bool:
    """Verify admin password in constant time."""
    if not is_admin_configured():
        return False
    return hmac.compare_digest(candidate.encode("utf-8"), settings.admin_password.encode("utf-8"))


def create_admin_token() -> str:
    """Issue a signed JWT valid for 12 hours."""
    if not is_admin_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Admin Studio is not configured. Set ADMIN_PASSWORD in .env.",
        )
    now = dt.datetime.now(dt.timezone.utc)
    payload = {
        "sub": "arnav-admin",
        "iat": int(now.timestamp()),
        "exp": int((now + dt.timedelta(hours=12)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    """FastAPI dependency validating Bearer JWT for admin mutations."""
    if not is_admin_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Admin Studio is disabled until ADMIN_PASSWORD is set in .env.",
        )
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    try:
        decoded = jwt.decode(
            credentials.credentials, settings.jwt_secret, algorithms=["HS256"]
        )
        return str(decoded.get("sub", "arnav-admin"))
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired admin token.",
        ) from exc
