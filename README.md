# Arnav Singh | Dynamic Multi-Language Portfolio & QUASAR AI

A full-stack, platform-agnostic personal portfolio powered by **Python (FastAPI)**, **TypeScript + React + Vite + Tailwind CSS**, **SQL (SQLite / PostgreSQL via SQLAlchemy)**, and **QUASAR AI (Google Gemini SDK)** — preserving 100% of Arnav Singh's verified personal, academic, internship, project, skill, and certification records.

---

## Multi-Language Architecture

- **Backend (Python 3.12 + FastAPI + SQLAlchemy + Pydantic):**
  - `backend/main.py`: Async REST API, SSE streaming endpoints, honeypot-protected contact intake, OpenAPI `/api/docs`, static asset & SPA serving.
  - `backend/database.py`: Relational ORM schema auto-seeded from verified `data/seed_portfolio.json`.
  - `backend/services/github_service.py`: Live GitHub REST API sync with SQLite TTL cache and verified baseline fallback.
  - `backend/services/quasar_service.py`: Live DB-grounded QUASAR AI with multi-turn SQL session memory, SSE streaming, and deterministic factual fallback.
  - `backend/services/auth_service.py`: Constant-time password verification + JWT authentication for the Owner Dynamic Studio (`/admin`).
- **Frontend (TypeScript + React 19 + Vite + Tailwind CSS):**
  - **3 Live Viewing Modes:** Cyber Showcase Mode, Interactive Terminal CLI Mode (`/terminal` or `?mode=terminal`), and Recruiter Fast-Track Mode (`/brief` or `?mode=recruiter`).
  - **Obsidian Dark & Daylight Observatory Modes:** Full Light/Dark theme switch + 4 accent palettes (`Crimson Core`, `Quasar Cyan`, `Solar Amber`, `Matrix Emerald`) + optional muted-by-default Web Audio API tactile feedback.
  - **Top Telemetry Strip & Floating Glassmorphic Bottom Dock:** Live IST clock, availability beacon, smooth section dock, and `Ctrl+K` / `Cmd+K` unified **QUASAR Command Palette**.
  - **Interactive Verified Infographics:** Skill Domain SVG Donut, Certification Issuer Distribution, Journey Composition Split, and Live GitHub Language Telemetry — all dynamically aggregated from verified database records.
  - **Systems-First Case Study Drawers (`?project=<slug>`):** Interactive architecture pipeline, engineering decisions, honest limitations, and live GitHub telemetry for all 6 verified projects.
  - **Orbit Lab (Client-Side HTML5 Canvas):** Interactive 2D K-Means clustering and Gradient Descent visualizers.
  - **Evidence-Based Skill Proof Matrix:** Clicking any skill surfaces matching projects, internships, and verified certifications.
  - **Owner Dynamic CMS Studio (`/admin`):** Manage live skills/projects, inspect persisted contact inbox messages, review visitor telemetry, and restore verified seed snapshots.
- **Database & Analytics (SQL):**
  - `sql/schema.sql` & `sql/analytics_queries.sql`: SQLite locally (`data/portfolio.db`) with drop-in PostgreSQL support via `DATABASE_URL`.

---

## Quick Start (Local Development)

### 1. Environment Setup

Copy `.env.example` to `.env` and set your keys:

```env
GOOGLE_API_KEY=your_gemini_api_key_here
ADMIN_PASSWORD=your_secure_admin_password
GITHUB_TOKEN=your_github_personal_access_token
```

`GITHUB_TOKEN` is recommended for reliable, higher-limit GitHub profile sync. Set it as a secret in your deployment environment; never commit the token.

Contact form email delivery requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, and `SMTP_PASSWORD` (use a Gmail App Password for the same account, not your regular password; spaces are stripped). Set these as deployment secrets; without them, the form reports that delivery failed instead of claiming an email was sent. `CONTACT_TO_EMAIL` defaults to the portfolio email.

### 2. Install Python & Frontend Dependencies

```bash
pip install -r requirements.txt
npm --prefix frontend install
npm --prefix frontend run build
```

### 3. Run the Unified Server

```bash
python app.py
```

Open `http://127.0.0.1:5000` in your browser.
- API Swagger Docs: `http://127.0.0.1:5000/api/docs`
- Terminal Mode: `http://127.0.0.1:5000/terminal`
- Recruiter Brief Mode: `http://127.0.0.1:5000/brief`
- Owner Studio: `http://127.0.0.1:5000/admin`

---

## Platform-Agnostic Deployment Options (Zero Lock-In)

1. **Docker / Google Cloud Run / Fly.io / VPS (Full-Stack Unified):**
   ```bash
   docker build -t arnav-portfolio .
   docker run -p 5000:5000 --env-file .env arnav-portfolio
   ```
2. **Firebase Hosting (Static CDN or Split with Cloud Run / Render Backend):**
   - `firebase.json` is pre-configured to serve `frontend/dist` cleanly with SPA rewrites.
   - Works out-of-the-box in zero-crash hybrid static mode (verified JSON snapshot + browser GitHub API + local QUASAR fallback), **or** set `VITE_API_BASE_URL=https://your-backend-url` in `frontend/.env` before `npm --prefix frontend run build` to connect Firebase Hosting directly to your Python FastAPI backend!
   ```bash
   npm --prefix frontend run build
   firebase deploy --only hosting
   ```
3. **Render / Railway / Heroku (`render.yaml` & `Procfile` included):**
   - Builds `requirements.txt` and `frontend/dist`, then launches `uvicorn app:app --host 0.0.0.0 --port $PORT`. Set `DATABASE_URL` to a PostgreSQL database for persistent inbox & CMS storage across deploys.

---

## Automated Verification

```bash
npm --prefix frontend run build
python -m pytest -v
```

---

## Connect With Me

- **Email:** arnavsinghark4276@gmail.com
- **LinkedIn:** [Arnav Singh](https://www.linkedin.com/in/arnav-singh-444335383)
- **GitHub:** [Arnav4276](https://github.com/Arnav4276)
- **Location:** Varanasi, UP
