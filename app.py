"""Entrypoint preserving `python app.py` and ASGI server deployment (`uvicorn app:app`)."""

from __future__ import annotations

import uvicorn

from backend.config import settings
from backend.main import app

__all__ = ["app"]

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=settings.debug,
    )
