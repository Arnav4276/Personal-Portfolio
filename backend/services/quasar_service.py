"""QUASAR AI conversational engine with live SQL grounding, session memory, streaming, and factual fallback."""

from __future__ import annotations

import json
import uuid
from typing import AsyncGenerator

from google import genai
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.config import settings
from backend.database import ChatMessage, ChatSession, utc_now
from backend.services.portfolio_service import get_context_dictionary

QUASAR_SYSTEM_PROMPT = """You are Quasar, a friendly, intelligent, and helpful AI assistant created by Arnav Singh.
Speak in a clear, natural, and everyday conversational tone so that anyone can easily understand you.
Keep your answers concise and accurate because they appear in a portfolio chat interface.
Do not use space, cosmic, or overly technical metaphors. Just be polite and highly helpful.
IMPORTANT RULES:
1. NEVER start your response with a large heading (like # or ##).
2. Always start your response with normal, regular-sized text.
3. Ground every factual claim strictly in the live portfolio knowledge base provided below. Never invent projects, metrics, dates, or credentials."""

MODELS_TO_TRY = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-pro",
    "gemini-1.5-flash-latest",
    "gemini-1.5-flash",
]


def _get_genai_client():
    if not settings.google_api_key:
        return None
    try:
        return genai.Client(api_key=settings.google_api_key)
    except Exception:
        return None


def ensure_session(db: Session, session_id: str | None) -> str:
    sid = (session_id or "").strip() or f"q-{uuid.uuid4().hex[:12]}"
    existing = db.get(ChatSession, sid)
    now = utc_now()
    if existing is None:
        db.add(ChatSession(id=sid, created_at=now, last_active_at=now))
    else:
        existing.last_active_at = now
    db.commit()
    return sid


def save_chat_message(
    db: Session, session_id: str, role: str, content: str, model_used: str | None = None
) -> None:
    db.add(
        ChatMessage(
            session_id=session_id,
            role=role,
            content=content,
            model_used=model_used,
            created_at=utc_now(),
        )
    )
    db.commit()


def get_session_history(db: Session, session_id: str, limit: int = 8) -> list[dict]:
    rows = list(
        db.scalars(
            select(ChatMessage)
            .where(ChatMessage.session_id == session_id)
            .order_by(ChatMessage.id.desc())
            .limit(limit)
        )
    )
    rows.reverse()
    return [{"role": r.role, "content": r.content} for r in rows]


def _build_prompt(user_msg: str, context: dict, history: list[dict]) -> str:
    history_lines = "\n".join(
        f"{msg['role'].upper()}: {msg['content']}" for msg in history[-6:]
    )
    context_str = json.dumps(context, indent=2)
    return (
        f"System Instructions: {QUASAR_SYSTEM_PROMPT}\n\n"
        f"CRITICAL KNOWLEDGE BASE (Live Database Snapshot):\n{context_str}\n\n"
        f"Recent Conversation History:\n{history_lines or 'None'}\n\n"
        f"User Message: {user_msg}"
    )


def grounded_fallback_reply(user_msg: str, context: dict, reason: str = "offline") -> str:
    """Deterministic factual fallback derived strictly from Arnav's SQL portfolio records."""
    q = user_msg.lower()
    personal = context["personal"]
    skills = context["skills"]
    projects = context["projects"]
    certs = context["certifications"]
    timeline = context["timeline"]

    prefix = (
        "I am answering directly from Arnav's verified portfolio records right now "
        f"({reason}):\n\n"
    )

    if any(k in q for k in ("skill", "stack", "tech", "python", "sql", "azure", "ml", "ai")):
        return (
            prefix
            + f"Arnav lists **{len(skills)} core technical & professional skills**: "
            + ", ".join(skills)
            + "."
        )

    if any(k in q for k in ("project", "repo", "quasar", "chronicle", "iris", "calculator", "sales", "career")):
        lines = "\n".join(
            f"- **{p['name']}**: {p['desc']} ([GitHub]({p['repo']}))" for p in projects
        )
        return prefix + f"Here are Arnav's **{len(projects)} featured projects**:\n\n{lines}"

    if any(k in q for k in ("cert", "badge", "simulation", "google", "microsoft", "deloitte", "goldman", "mastercard")):
        lines = "\n".join(
            f"- **{c['title']}** ({c['issuer']})" for c in certs
        )
        return prefix + f"Arnav holds **{len(certs)} verified certifications & simulations**:\n\n{lines}"

    if any(k in q for k in ("intern", "work", "experience", "decode", "pinnacle", "edu", "college", "gla", "school", "timeline", "journey")):
        lines = "\n".join(
            f"- **{t['year']}** — {t['title']} at {t['subtitle']}" for t in timeline
        )
        return prefix + f"Here is Arnav's verified journey & experience timeline:\n\n{lines}"

    if any(k in q for k in ("contact", "email", "hire", "reach", "linkedin", "github", "location", "where")):
        return (
            prefix
            + f"You can reach **Arnav Singh** ({personal['location']}) via:\n\n"
            + f"- Email: `{personal['email']}`\n"
            + f"- LinkedIn: {personal['linkedin']}\n"
            + f"- GitHub: {personal['github']}\n"
            + "- Or use the **Establish Connection** form directly on this page."
        )

    work_orgs = [t["subtitle"] for t in timeline if t["type"] == "work"]
    work_phrase = (
        f"internships at {', '.join(work_orgs)}" if work_orgs else personal["internships_summary"]
    )
    return (
        prefix
        + f"**{personal['name']}** is a {personal['headline']} based in {personal['location']}. "
        + f"His portfolio highlights **{len(projects)} featured projects**, **{len(certs)} certifications**, "
        + f"**{len(skills)} technical skills**, and {work_phrase}. "
        + "Ask me specifically about his projects, skills, certifications, timeline, or contact details!"
    )


def generate_reply(db: Session, user_msg: str, session_id: str | None = None) -> dict:
    """Synchronous/standard QUASAR response with DB memory and grounded fallback."""
    sid = ensure_session(db, session_id)
    history = get_session_history(db, sid)
    context = get_context_dictionary(db)
    save_chat_message(db, sid, "user", user_msg)

    client = _get_genai_client()
    if client is None:
        answer = grounded_fallback_reply(user_msg, context, reason="API key unavailable")
        save_chat_message(db, sid, "assistant", answer, model_used="local-grounded-fallback")
        return {"response": answer, "session_id": sid, "model": "local-grounded-fallback"}

    prompt = _build_prompt(user_msg, context, history)
    last_error = "Gemini model unavailable"
    for model_name in MODELS_TO_TRY:
        try:
            response = client.models.generate_content(model=model_name, contents=prompt)
            if response and response.text:
                text = response.text.strip()
                save_chat_message(db, sid, "assistant", text, model_used=model_name)
                return {"response": text, "session_id": sid, "model": model_name}
        except Exception as exc:
            last_error = str(exc).lower()
            if "429" in last_error or "quota" in last_error or "rate limit" in last_error:
                answer = grounded_fallback_reply(
                    user_msg, context, reason="Gemini free-tier rate limit reached"
                )
                save_chat_message(db, sid, "assistant", answer, model_used="local-grounded-fallback")
                return {"response": answer, "session_id": sid, "model": "local-grounded-fallback"}
            continue

    answer = grounded_fallback_reply(user_msg, context, reason="neural net temporarily offline")
    save_chat_message(db, sid, "assistant", answer, model_used="local-grounded-fallback")
    return {"response": answer, "session_id": sid, "model": "local-grounded-fallback", "warning": last_error}


async def stream_reply(
    db: Session, user_msg: str, session_id: str | None = None
) -> AsyncGenerator[str, None]:
    """Yield Server-Sent Events (SSE) payloads for live streaming chat."""
    sid = ensure_session(db, session_id)
    history = get_session_history(db, sid)
    context = get_context_dictionary(db)
    save_chat_message(db, sid, "user", user_msg)

    yield f"data: {json.dumps({'type': 'meta', 'session_id': sid})}\n\n"

    client = _get_genai_client()
    if client is not None:
        prompt = _build_prompt(user_msg, context, history)
        for model_name in MODELS_TO_TRY:
            try:
                accumulated: list[str] = []
                for chunk in client.models.generate_content_stream(
                    model=model_name, contents=prompt
                ):
                    piece = getattr(chunk, "text", None)
                    if piece:
                        accumulated.append(piece)
                        yield f"data: {json.dumps({'type': 'chunk', 'text': piece})}\n\n"
                full_text = "".join(accumulated).strip()
                if full_text:
                    save_chat_message(db, sid, "assistant", full_text, model_used=model_name)
                    yield f"data: {json.dumps({'type': 'done', 'model': model_name, 'session_id': sid})}\n\n"
                    return
            except Exception as exc:
                err = str(exc).lower()
                if "429" in err or "quota" in err or "rate limit" in err:
                    break
                continue

    fallback = grounded_fallback_reply(
        user_msg,
        context,
        reason="API key missing" if client is None else "live LLM offline or rate-limited",
    )
    words = fallback.split(" ")
    batch_size = 5
    for idx in range(0, len(words), batch_size):
        piece = " ".join(words[idx : idx + batch_size])
        if idx + batch_size < len(words):
            piece += " "
        yield f"data: {json.dumps({'type': 'chunk', 'text': piece})}\n\n"

    save_chat_message(db, sid, "assistant", fallback, model_used="local-grounded-fallback")
    yield f"data: {json.dumps({'type': 'done', 'model': 'local-grounded-fallback', 'session_id': sid})}\n\n"
