<div align="center">

<!-- Animated Header Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:070709,45:4a0710,100:cc0000&height=210&section=header&text=ARNAV%20SINGH&fontSize=54&fontColor=ffffff&fontAlignY=38&desc=AI%20Builder%20%E2%80%A2%20Data%20Engineering%20%E2%80%A2%20QUASAR%20Portfolio&descAlignY=58&descSize=16&animation=fadeIn" width="100%" alt="Arnav Singh Portfolio Header" />

<!-- Dynamic Typing Tagline -->
<a href="https://github.com/Arnav4276">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=2600&pause=900&color=E63946&center=true&vCenter=true&width=700&lines=Building+Resilient+ETL+Pipelines;Data+Engineering+%26+Human-Centric+Design;Machine+Learning%2C+LLMs+%26+QUASAR+AI;Interstellar+UI+%E2%80%A2+B.Tech+CS+(AIML)+%40+GLA+University" alt="Dynamic Portfolio Tagline" />
</a>

<br/>

<!-- Core Stack & Deployment Badges -->
<p>
  <img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 22+" />
  <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Gemini_AI-QUASAR-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini AI" />
  <img src="https://img.shields.io/badge/Vercel-Full--Stack_Ready-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel Full-Stack Ready" />
</p>

<!-- Quick Jump Bar -->
<p>
  <a href="#-signature-experience"><strong>Features</strong></a> •
  <a href="#-system-architecture"><strong>Architecture</strong></a> •
  <a href="#-featured-projects"><strong>Projects</strong></a> •
  <a href="#-journey--internships"><strong>Journey</strong></a> •
  <a href="#-deploy-free-no-card-on-vercel"><strong>Deploy</strong></a> •
  <a href="#-local-development"><strong>Quick Start</strong></a> •
  <a href="#-connect-with-me"><strong>Connect</strong></a>
</p>

</div>

---

<div align="center">

### Portfolio Snapshot at a Glance

| Verified Projects | Verified Certifications | Technical Skills | Industry Internships | Experience Modes |
| :---: | :---: | :---: | :---: | :---: |
| **8** Flagship Builds | **15** Credentials & Sims | **17** Domain-Grouped | **3** Completed Roles | **3** Live Views (`Showcase` · `Terminal` · `Brief`) |

</div>

> **An interstellar, full-stack developer portfolio** engineered with **Node.js 22**, **Express 5**, **React 19**, **Vite**, **Tailwind CSS v4**, and **Google Gemini (`@google/genai`)** — uniting interactive ML simulations, real-time GitHub telemetry, an embedded AI assistant (**QUASAR**), a command-line interface, and an executive recruiter brief under a single unified server.

---

## ✨ Signature Experience

| Module | What It Delivers | Access / Trigger |
| :--- | :--- | :--- |
| **Interstellar Observatory UI** | Custom HTML5 starfield & nebula canvas background, kinetic typographic hero reveal, 3D-tilting portrait card, and transparent 3-column architectural footer | Landing Page (`#intro`) |
| **3 Live Experience Modes** | Switch seamlessly between **Cyber Showcase**, **Interactive Terminal CLI**, and **Executive Recruiter Brief** | Top Navbar · `?mode=terminal` · `?mode=recruiter` |
| **QUASAR AI Assistant** | Context-aware portfolio chatbot with SSE token streaming powered by `@google/genai`, session memory, and zero-fail deterministic fallback | Floating Launcher · `ASK QUASAR` |
| **Unified Command Palette** | Fuzzy-search projects, skills, certifications, themes, and section jumps in milliseconds | `Ctrl + K` / `Cmd + K` |
| **Live Portfolio Infographics** | Interactive SVG breakdown charts across Skill Domains, Certification Issuers, Journey Composition, and Live GitHub Languages | `#about` |
| **Evidence-Based Skill Matrix** | Clicking any skill filters matching Proof of Work across shipped projects, internships, and verified certificates | `#skills` |
| **Orbit Lab ML Sandbox** | Pure client-side HTML5 Canvas playground to run live **2D K-Means Clustering** & **Gradient Descent** step-by-step | `#orbit-lab` |
| **4 Palettes & 2 Color Schemes** | Instant switching between **Obsidian Dark** and **Daylight Observatory Light** across `Crimson Core`, `Quasar Cyan`, `Solar Amber`, & `Matrix Emerald` | Navbar Palette Controls |
| **Owner CMS Studio** | JWT-authenticated admin console to manage skills/projects, read contact inbox messages, inspect telemetry, and restore verified seeds | `/admin` · Lock Button |

---

## 🏗 System Architecture

Everything runs from **one unified Node.js 22 server (`server.ts`)** — serving API routes, QUASAR AI streaming, GitHub sync caching, resume downloads, and the compiled React SPA from a single port (`PORT` / `3000`) with zero CORS friction.

```mermaid
flowchart LR
    Visitor["Browser Client<br/>React 19 + Vite + Tailwind v4"]

    subgraph UnifiedServer["Unified Node.js 22 + Express 5 Server (server.ts)"]
        SPA["Static SPA & Assets<br/>frontend/dist + static/"]
        Seed["Seed & State Engine<br/>data/seed_portfolio.json"]
        Quasar["QUASAR AI Service<br/>SSE Streaming + Fallback"]
        GH["GitHub Telemetry Sync<br/>TTL Cache + Contribution Feed"]
        Auth["Admin CMS & Contact API<br/>JWT Auth + Webhook Intake"]
    end

    Gemini["Google Gemini API<br/>@google/genai"]
    GitHubAPI["GitHub REST API<br/>github.com/Arnav4276"]

    Visitor -- "GET / & /static/*" --> SPA
    Visitor -- "GET /api/portfolio" --> Seed
    Visitor -- "POST /api/chat/stream" --> Quasar
    Visitor -- "GET /api/stats" --> GH
    Visitor -- "POST /api/contact & /api/admin/*" --> Auth

    Quasar -- "Live LLM Inference" --> Gemini
    GH -- "Profile & Repo Metrics" --> GitHubAPI
```

<details>
<summary><strong>Explore Core Project Structure</strong></summary>

```text
├── server.ts                  # Unified Express 5 backend + SPA & Vite dev middleware
├── api/index.ts               # Vercel Serverless Function wrapper exporting Express app
├── vercel.json                # Vercel full-stack build, rewrite & asset bundling config
├── data/seed_portfolio.json   # Verified baseline data (profile, skills, certs, projects, timeline)
├── static/                    # Static profile & resume PNG assets served by Express
├── render.yaml                # Render Web Service Node.js deployment blueprint
├── Dockerfile                 # Multi-stage Node 22 Alpine production container
├── Procfile                   # Production process entrypoint
├── package.json               # Root scripts (dev, build, start, lint) & Node >=22.18 engine
└── frontend/
    ├── index.html             # HTML entry point & typography setup
    ├── vite.config.ts         # Vite build configuration (outputs to frontend/dist)
    ├── public/                # Public favicons, transparent portrait, static fallback assets
    └── src/
        ├── App.tsx            # Top-level state, modes, theme persistence & modal orchestration
        ├── index.css          # Tailwind v4 tokens, Light/Dark themes & kinetic animations
        ├── lib/api.ts         # Typed API client with resilient static/offline fallbacks
        ├── data/fallbackSeed.json
        └── components/        # Modular UI sections (Hero, About, Journey, Skills, Projects, GitHub, OrbitLab, QUASAR, Footer, Admin, Terminal, Brief)
```

</details>

---

## 🚀 Featured Projects

| # | Project | Domain | Core Stack | Links |
| :-: | :--- | :--- | :--- | :--- |
| **01** | **QUASAR — The AI Chatbot** | Generative AI | `Python` · `Chainlit` · `GenAI` | [GitHub](https://github.com/Arnav4276/QUASAR--The_AI_Chat_Bot) |
| **02** | **AI Portfolio Generator** | Generative AI | `Python` · `Flask` · `Gemini API` · `Jinja2` | [GitHub](https://github.com/Arnav4276/AI-Portfolio-Generator) · [Live](https://ai-portfolio-generator-six-chi.vercel.app/) |
| **03** | **DevSecOps Alert Noise Reduction & Patching** | Cybersecurity | `FastAPI` · `Gemini API` · `Bandit` · `Semgrep` · `Next.js` | [GitHub](https://github.com/Arnav4276/AIML-MINI-PROJECT) · [Live](https://miniproject22-27521.firebaseapp.com/) |
| **04** | **Sales Dashboard** | Data Analytics | `Python` · `Streamlit` · `Plotly` · `PostgreSQL` | [GitHub](https://github.com/Arnav4276/Sales-Dashboard) |
| **05** | **Apsidal - The Career Predictor** | Machine Learning | `Python` · `ML` · `Web Dev` | [GitHub](https://github.com/Arnav4276/Decode-Labs-Career-Predictor) · [Live](https://apsidal.vercel.app/) |
| **06** | **Decode Labs Iris Classifier** | Machine Learning | `Python` · `EDA` · `Data Science` | [GitHub](https://github.com/Arnav4276/Decode-Labs-Iris-Classifier) |
| **07** | **Chronicle — Blog Platform** | Web Development | `Frontend` · `Full-Stack` | [GitHub](https://github.com/Arnav4276/Chronicle--The-Blog-Post-Website) |
| **08** | **Scientific Desktop Calculator** | Software Engineering | `Python` · `Desktop UI` | [GitHub](https://github.com/Arnav4276/Scientific-Desktop-Calculator) |

---

## 🧭 Journey & Internships

<details open>
<summary><strong>Education & Industry Timeline (Click to collapse)</strong></summary>

- **07/2026 – 09/2026 · Summer Internship @ SkillCred**
  - Engineered **AI Portfolio Generator** (resume-parsing generative AI web app) and an interactive **Sales Dashboard** with Streamlit, PostgreSQL, Supabase & Postman APIs, alongside RNN/LSTM & Transformer workflows.
- **06/2026 – 07/2026 · Python Developer Intern @ Pinnacle Labs**
  - Collaborated in a startup engineering environment building **Scientific Desktop Calculator App** and **Chronicle — The Blog Post Website**.
- **06/2026 – 07/2026 · Artificial Intelligence Intern @ Decode Labs**
  - Bridged academic ML theory to production problem-solving by building **QUASAR — The AI Chatbot**, **Iris Dataset Classifier**, and **Apsidal - The Career Predictor**.
- **01/2025 – 12/2029 · B.Tech CS (AIML) @ GLA University, Mathura**
  - Merging technical rigour across Python, C, SQL, and ML with human-centric design thinking.
- **01/2021 – 12/2025 · High Schooling & Intermediate @ Sunbeam English School Bhagwanpur**

</details>

---

## ▲ Deploy Free (No Card) on Vercel

This repository includes `vercel.json` and `api/index.ts` so both the **React/Vite frontend** (`frontend/dist`) and **Express 5 backend** (`/api/*` & `/download/*`) deploy together on **Vercel** for free without a credit card:

1. Push your latest code to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new), log in with GitHub, and click **Import** on this repository.
3. Leave the framework/build settings as detected (already configured in `vercel.json`: **Build Command** `npm run build`, **Output Directory** `frontend/dist`).
4. *(Optional)* Under **Environment Variables**, add:
   - `GEMINI_API_KEY` *(enables live Gemini responses in QUASAR Chat)*
   - `ADMIN_PASSWORD` *(enables `/admin` Owner Studio)*
   - `GITHUB_TOKEN` *(higher GitHub API rate limits for live repository/contribution sync)*
   - `CONTACT_WEBHOOK_URL` / `CONTACT_TO_EMAIL` *(optional contact notifications)*
5. Click **Deploy** at the bottom of the page.

<details>
<summary><strong>Alternative: Docker / Render Container</strong></summary>

```bash
docker build -t arnav-portfolio .
docker run -p 7860:7860 --env-file .env arnav-portfolio
```

Or deploy on Render (`render.yaml` included) with `npm install --include=dev && npm run build` and `npm start`.

</details>

---

## 🛠 Local Development

### 1. Prerequisites
- **Node.js `>= 22.18.0`** (runs `server.ts` natively and builds the Vite frontend)

### 2. Install & Run

```bash
# 1. Copy environment template (all keys are optional for local preview)
cp .env.example .env

# 2. Install dependencies
npm install --include=dev

# 3. Start unified dev server (Express API + Vite SPA on port 3000)
npm run dev
```

### 3. Production Build & Type Verification

```bash
npm run lint     # TypeScript verification across frontend & server.ts
npm run build    # Compiles React + Tailwind v4 bundle to frontend/dist
npm start        # Starts Node.js production server (set NODE_ENV=production)
```

---

## 🧰 Tech Stack

<div align="center">
  <img src="https://skillicons.dev/icons?i=ts,react,vite,tailwind,nodejs,express,python,mysql,postgres,docker,git,github" alt="Tech Stack Icons" />
</div>

---

## 🤝 Connect With Me

<div align="center">

<a href="mailto:arnavsinghark4276@gmail.com">
  <img src="https://img.shields.io/badge/Email-arnavsinghark4276%40gmail.com-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Email Arnav Singh" />
</a>
<a href="https://www.linkedin.com/in/arnav-singh-444335383">
  <img src="https://img.shields.io/badge/LinkedIn-Arnav%20Singh-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn Arnav Singh" />
</a>
<a href="https://github.com/Arnav4276">
  <img src="https://img.shields.io/badge/GitHub-Arnav4276-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Arnav4276" />
</a>

<br/><br/>

<sub><strong>Varanasi / Mathura, UP, India</strong> • Open to Internships, AI/ML Collaborations & Data Engineering Roles</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:cc0000,55:4a0710,100:070709&height=110&section=footer" width="100%" alt="Arnav Singh Footer Wave" />

</div>
