# ASRT Platform

The digital ecosystem for **ASRT** — bringing Indian and international sim racers together.

Built as an extensible, production-oriented monorepo supporting:
- Public motorsport web platform (`apps/web` — Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Three.js)
- Modular REST API & Owner Control Centre backend (`apps/api` — Python FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL)
- Future independent **ARC Discord Bot** integration (`services/arc-bot`)
- Future modular **AI Services** (`services/ai-services`, including driver portrait generation with explicit driver approval)

> **Independence Guarantee:** The ASRT website and API operate completely independently of the ARC Discord bot and external AI services.

---

## Repository Structure

```text
E:\ASRT-Platform/
├── apps/
│   ├── web/                 # Next.js App Router frontend & motorsport design system
│   └── api/                 # FastAPI backend, PostgreSQL schema, Alembic migrations, CMS API
├── services/
│   ├── arc-bot/             # Reserved workspace & API contract notes for future ARC Discord bot
│   └── ai-services/         # Reserved workspace for modular AI portrait & automation providers
├── docs/
│   ├── ARCHITECTURE.md      # System design, security model, and integration boundaries
│   ├── DATABASE_SCHEMA.md   # PostgreSQL data model & data-integrity rules
│   └── DESIGN_SYSTEM.md     # Motorsport visual language & CMS brand-token architecture
├── scripts/
│   └── dev.ps1              # Windows PowerShell helper for local development
├── docker-compose.yml       # Full Docker stack (PostgreSQL 16, Redis 7, FastAPI, Next.js)
├── .env.example             # Environment variable template (never commit real secrets)
└── PROJECT_STATUS.md        # Live milestone tracker, test results, and next actions
```

---

## Quick Start (Local Development on Windows)

### 1. Environment Configuration
Copy `.env.example` to `.env` and review the settings:
```powershell
Copy-Item .env.example .env
```
By default for local development without Docker/PostgreSQL installed, `apps/api` supports a local SQLite fallback (`sqlite+aiosqlite:///./asrt_dev.db`) while maintaining full PostgreSQL 16 compatibility via SQLAlchemy 2.0 and Alembic.

### 2. Start the FastAPI Backend
```powershell
cd apps\api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
API docs are available at `http://127.0.0.1:8000/api/docs`.

### 3. Start the Next.js Frontend
```powershell
cd apps\web
npm install
npm run dev
```
The website is available at `http://127.0.0.1:3000`.

### 4. Production / Docker Stack
Once Docker Desktop is installed:
```powershell
docker compose up --build
```

---

## Core Engineering Principles

1. **Data Integrity First:** Never fabricate drivers, partners, sponsors, race results, Steam ownership, or external rankings. Verified, self-declared, and unavailable data are strictly separated.
2. **Owner-Manageable Design:** Every brand color, font, logo, section text, link, media asset, and section ordering is structured for visual editing via the private Owner Control Centre.
3. **Zero Secrets in Source Code:** All credentials, OAuth secrets, database URLs, and API keys live exclusively in environment variables.
4. **Page-by-Page Visual Approval:** Each public page is previewed and approved individually before locking its design.
