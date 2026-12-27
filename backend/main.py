"""FastAPI application serving the Dynamic Multi-Language Portfolio, QUASAR AI, and Owner CMS."""

from __future__ import annotations

import datetime as dt
import asyncio
import json
import logging
import smtplib
import uuid
from contextlib import asynccontextmanager
from typing import AsyncGenerator

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.config import FRONTEND_DIST_DIR, STATIC_DIR, settings
from backend.database import (
    AnalyticsEvent,
    ContactMessage,
    SessionLocal,
    get_db,
    init_db,
    seed_db,
    utc_now,
)
from backend.schemas import (
    AdminLoginIn,
    AnalyticsEventIn,
    CertificationIn,
    ChatRequestIn,
    ContactOut,
    ContactRequestIn,
    MessageStatusUpdateIn,
    ProfileUpdateIn,
    ProjectIn,
    SkillIn,
    TimelineItemIn,
)
from backend.services.auth_service import (
    create_admin_token,
    is_admin_configured,
    require_admin,
    verify_admin_password,
)
from backend.services.contact_email_service import (
    ContactEmailConfigurationError,
    send_contact_email,
)

logger = logging.getLogger(__name__)
from backend.services.github_service import get_live_stats
from backend.services.portfolio_service import (
    create_certification,
    create_project,
    create_skill,
    create_timeline_item,
    delete_certification,
    delete_project,
    delete_skill,
    delete_timeline_item,
    get_analytics_summary,
    get_portfolio_bundle,
    increment_project_click,
    update_profile,
)
from backend.services.quasar_service import (
    generate_reply,
    get_session_history,
    stream_reply,
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    init_db()
    with SessionLocal() as db:
        seed_db(db)
    yield


app = FastAPI(
    title="Arnav Singh Dynamic Portfolio API",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

assets_dir = FRONTEND_DIST_DIR / "assets"
if assets_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")


def _record_event(
    db: Session,
    event_type: str,
    target: str | None = None,
    metadata: dict | None = None,
    session_id: str | None = None,
) -> None:
    db.add(
        AnalyticsEvent(
            event_type=event_type,
            target=target,
            metadata_json=json.dumps(metadata) if metadata else None,
            session_id=session_id,
            created_at=utc_now(),
        )
    )
    db.commit()


# --- HEALTH & SYSTEM ---
@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": "arnav-dynamic-portfolio",
        "quasar_ai_configured": bool(settings.google_api_key),
        "admin_configured": is_admin_configured(),
        "frontend_built": (FRONTEND_DIST_DIR / "index.html").exists(),
        "timestamp": utc_now().isoformat(),
    }


# --- PUBLIC DYNAMIC PORTFOLIO ENDPOINTS ---
@app.get("/api/portfolio")
def read_portfolio(
    q: str | None = Query(default=None, description="Optional search filter across sections"),
    db: Session = Depends(get_db),
):
    bundle = get_portfolio_bundle(db, include_hidden=False)
    if not q or not q.strip():
        return bundle.model_dump()

    needle = q.strip().lower()
    data = bundle.model_dump()
    data["skills"] = [
        s for s in data["skills"] if needle in s["name"].lower() or needle in s["category"].lower()
    ]
    data["certifications"] = [
        c
        for c in data["certifications"]
        if needle in c["title"].lower() or needle in c["issuer"].lower()
    ]
    data["projects"] = [
        p
        for p in data["projects"]
        if needle in p["name"].lower()
        or needle in p["desc"].lower()
        or needle in p["domain"].lower()
        or any(needle in tag.lower() for tag in p["tags"])
    ]
    data["timeline"] = [
        t
        for t in data["timeline"]
        if needle in t["title"].lower()
        or needle in t["subtitle"].lower()
        or needle in t["year"].lower()
    ]
    return data


@app.get("/api/portfolio/export")
def export_portfolio_json(db: Session = Depends(get_db)):
    bundle = get_portfolio_bundle(db, include_hidden=False)
    return JSONResponse(
        content=bundle.model_dump(),
        headers={"Content-Disposition": 'attachment; filename="arnav-singh-portfolio.json"'},
    )


@app.get("/api/stats")
async def read_stats(
    refresh: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    stats = await get_live_stats(db, force_refresh=refresh)
    return stats.model_dump()


@app.get("/api/analytics/summary")
def read_analytics_summary(db: Session = Depends(get_db)) -> dict:
    return get_analytics_summary(db)


@app.post("/api/analytics/event", status_code=status.HTTP_201_CREATED)
def track_analytics_event(
    payload: AnalyticsEventIn,
    db: Session = Depends(get_db),
) -> dict:
    if payload.event_type == "project_click" and payload.target:
        increment_project_click(db, payload.target)
    _record_event(
        db,
        event_type=payload.event_type,
        target=payload.target,
        metadata=payload.metadata,
        session_id=payload.session_id,
    )
    return {"status": "recorded"}


@app.post("/api/projects/{slug_or_id}/click")
def record_project_click(slug_or_id: str, db: Session = Depends(get_db)) -> dict:
    clicks = increment_project_click(db, slug_or_id)
    if clicks is None:
        raise HTTPException(status_code=404, detail="Project not found")
    _record_event(db, event_type="project_click", target=slug_or_id)
    return {"slug": slug_or_id, "clicks_count": clicks}


@app.get("/download/resume")
def download_resume(db: Session = Depends(get_db)):
    path = STATIC_DIR / "resume.png"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Resume file not found.")
    _record_event(db, event_type="resume_download", target="resume.png")
    return FileResponse(
        path=str(path),
        media_type="image/png",
        filename="Arnav_Singh_Resume.png",
    )


@app.post("/api/contact")
async def submit_contact(request: Request, db: Session = Depends(get_db)):
    content_type = request.headers.get("content-type", "").lower()
    try:
        if "application/json" in content_type:
            raw_data = await request.json()
        else:
            form_data = await request.form()
            raw_data = {
                "name": form_data.get("name", ""),
                "email": form_data.get("email", ""),
                "subject": form_data.get("subject") or "Portfolio Inquiry",
                "message": form_data.get("message", ""),
                "website": form_data.get("website", ""),
            }
        validated = ContactRequestIn(**raw_data)
    except ValidationError as exc:
        first_err = exc.errors()[0].get("msg", "Invalid contact submission.")
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": first_err},
        )
    except Exception:
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": "All fields are required."},
        )

    # Silent honeypot trap for automated spam bots
    if validated.website.strip():
        return {"status": "success", "message": "Message sent successfully!"}

    date_part = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d")
    ref_id = f"MSG-{date_part}-{uuid.uuid4().hex[:6].upper()}"
    client_host = request.client.host if request.client else None

    msg = ContactMessage(
        reference_id=ref_id,
        name=validated.name.strip(),
        email=validated.email.strip(),
        subject=validated.subject.strip(),
        message=validated.message.strip(),
        status="unread",
        source_ip=client_host,
        created_at=utc_now(),
    )
    db.add(msg)
    db.commit()

    _record_event(db, event_type="contact_submission", target=ref_id)

    try:
        await asyncio.to_thread(send_contact_email, msg, settings)
    except ContactEmailConfigurationError as exc:
        logger.error("Contact message %s could not be emailed: %s", ref_id, exc)
        return JSONResponse(
            status_code=503,
            content={
                "status": "error",
                "message": (
                    f"Message saved, but email delivery is not configured correctly: {exc} "
                    f"Please email {settings.contact_to_email} directly."
                ),
                "reference_id": ref_id,
            },
        )
    except smtplib.SMTPServerDisconnected:
        logger.exception("SMTP disconnected while authenticating contact message %s", ref_id)
        return JSONResponse(
            status_code=502,
            content={
                "status": "error",
                "message": (
                    "Gmail closed the sign-in connection. Use a Google App Password for the "
                    "same account as SMTP_USERNAME, without spaces."
                ),
                "reference_id": ref_id,
            },
        )
    except (smtplib.SMTPException, OSError, ValueError) as exc:
        logger.exception("Email delivery failed for contact message %s", ref_id)
        return JSONResponse(
            status_code=502,
            content={
                "status": "error",
                "message": (
                    "Message saved, but email delivery failed. "
                    f"Please email {settings.contact_to_email} directly."
                ),
                "reference_id": ref_id,
            },
        )

    if settings.contact_webhook_url:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                response = await client.post(
                    settings.contact_webhook_url,
                    json={
                        "text": f"New portfolio inquiry ({ref_id}) from {msg.name} <{msg.email}>: {msg.message}"
                    },
                )
                response.raise_for_status()
        except httpx.HTTPError:
            logger.warning("Optional contact webhook failed for message %s", ref_id)

    return {
        "status": "success",
        "message": "Email sent successfully!",
        "reference_id": ref_id,
    }


# --- QUASAR AI CONVERSATIONAL ENDPOINTS ---
@app.post("/api/chat")
def quasar_chat(payload: ChatRequestIn, db: Session = Depends(get_db)) -> dict:
    user_msg = payload.message.strip()
    if not user_msg:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    _record_event(db, event_type="quasar_chat", target="standard", session_id=payload.session_id)
    return generate_reply(db, user_msg, session_id=payload.session_id)


@app.post("/api/chat/stream")
async def quasar_chat_stream(payload: ChatRequestIn, db: Session = Depends(get_db)):
    user_msg = payload.message.strip()
    if not user_msg:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    _record_event(db, event_type="quasar_chat", target="stream", session_id=payload.session_id)
    return StreamingResponse(
        stream_reply(db, user_msg, session_id=payload.session_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/chat/history/{session_id}")
def quasar_chat_history(session_id: str, db: Session = Depends(get_db)) -> dict:
    return {"session_id": session_id, "messages": get_session_history(db, session_id, limit=30)}


# --- OWNER DYNAMIC CMS / ADMIN ENDPOINTS ---
@app.get("/api/admin/status")
def admin_status() -> dict:
    return {"configured": is_admin_configured()}


@app.post("/api/admin/login")
def admin_login(payload: AdminLoginIn) -> dict:
    if not is_admin_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Admin Studio is not configured. Add ADMIN_PASSWORD to .env.",
        )
    if not verify_admin_password(payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect admin password.",
        )
    return {"token": create_admin_token(), "token_type": "bearer"}


@app.get("/api/admin/overview")
def admin_overview(
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    bundle = get_portfolio_bundle(db, include_hidden=True)
    messages = list(
        db.scalars(select(ContactMessage).order_by(ContactMessage.created_at.desc()))
    )
    return {
        "portfolio": bundle.model_dump(),
        "messages": [
            ContactOut(
                id=m.id,
                reference_id=m.reference_id,
                name=m.name,
                email=m.email,
                subject=m.subject,
                message=m.message,
                status=m.status,
                created_at=m.created_at.isoformat(),
            ).model_dump()
            for m in messages
        ],
        "analytics": get_analytics_summary(db),
    }


@app.put("/api/admin/profile")
def admin_update_profile(
    payload: ProfileUpdateIn,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    update_profile(db, payload)
    return {"status": "updated"}


@app.post("/api/admin/skills", status_code=status.HTTP_201_CREATED)
def admin_add_skill(
    payload: SkillIn,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    row = create_skill(db, payload)
    return {"id": row.id, "name": row.name, "category": row.category}


@app.delete("/api/admin/skills/{skill_id}")
def admin_remove_skill(
    skill_id: int,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    if not delete_skill(db, skill_id):
        raise HTTPException(status_code=404, detail="Skill not found")
    return {"status": "deleted"}


@app.post("/api/admin/certifications", status_code=status.HTTP_201_CREATED)
def admin_add_certification(
    payload: CertificationIn,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    row = create_certification(db, payload)
    return {"id": row.id, "title": row.title, "issuer": row.issuer}


@app.delete("/api/admin/certifications/{cert_id}")
def admin_remove_certification(
    cert_id: int,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    if not delete_certification(db, cert_id):
        raise HTTPException(status_code=404, detail="Certification not found")
    return {"status": "deleted"}


@app.post("/api/admin/projects", status_code=status.HTTP_201_CREATED)
def admin_add_project(
    payload: ProjectIn,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    row = create_project(db, payload)
    return {"id": row.id, "slug": row.slug, "name": row.name}


@app.delete("/api/admin/projects/{project_id}")
def admin_remove_project(
    project_id: int,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    if not delete_project(db, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted"}


@app.post("/api/admin/timeline", status_code=status.HTTP_201_CREATED)
def admin_add_timeline(
    payload: TimelineItemIn,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    row = create_timeline_item(db, payload)
    return {"id": row.id, "title": row.title}


@app.delete("/api/admin/timeline/{item_id}")
def admin_remove_timeline(
    item_id: int,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    if not delete_timeline_item(db, item_id):
        raise HTTPException(status_code=404, detail="Timeline item not found")
    return {"status": "deleted"}


@app.patch("/api/admin/messages/{msg_id}")
def admin_update_message_status(
    msg_id: int,
    payload: MessageStatusUpdateIn,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    row = db.get(ContactMessage, msg_id)
    if not row:
        raise HTTPException(status_code=404, detail="Message not found")
    row.status = payload.status
    db.commit()
    return {"id": row.id, "status": row.status}


@app.delete("/api/admin/messages/{msg_id}")
def admin_delete_message(
    msg_id: int,
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    row = db.get(ContactMessage, msg_id)
    if not row:
        raise HTTPException(status_code=404, detail="Message not found")
    db.delete(row)
    db.commit()
    return {"status": "deleted"}


@app.post("/api/admin/reset-seed")
def admin_reset_to_seed(
    _admin: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    seed_db(db, force_reset=True)
    return {"status": "restored"}


# --- FRONTEND SPA SERVING ---
def _serve_spa():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file), media_type="text/html")
    return HTMLResponse(
        content=(
            "<html><body style='background:#050505;color:#f3f3f3;font-family:sans-serif;padding:40px'>"
            "<h1>Frontend build missing</h1>"
            "<p>Run <code>cd frontend && npm install && npm run build</code> to build the TypeScript React UI, "
            "or run the Vite dev server with <code>npm run dev</code>.</p>"
            "<p>API documentation is live at <a style='color:#cc0000' href='/api/docs'>/api/docs</a>.</p>"
            "</body></html>"
        ),
        status_code=200,
    )


@app.get("/")
def serve_root():
    return _serve_spa()


@app.get("/{full_path:path}")
def serve_spa_catchall(full_path: str):
    if full_path.startswith(("api/", "static/", "assets/", "download/")):
        raise HTTPException(status_code=404, detail="Resource not found")
    static_candidate = FRONTEND_DIST_DIR / full_path
    if static_candidate.is_file():
        return FileResponse(str(static_candidate))
    return _serve_spa()
