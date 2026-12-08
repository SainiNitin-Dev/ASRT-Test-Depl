# ASRT Platform — Phased Delivery Roadmap

This roadmap tracks the structured, milestone-by-milestone construction of the ASRT Platform, following the page-by-page visual design approval process.

## Milestone 1 — Foundation, Architecture & Homepage (Current)
- Monorepo structure at `E:\ASRT-Platform` + Git repository.
- FastAPI backend + complete 21-table PostgreSQL-compatible SQLAlchemy 2.0 schema + Alembic migrations.
- Next.js 15 + React + TypeScript + Tailwind CSS + Framer Motion + Three.js motorsport design system.
- CMS-driven ASRT Homepage with all required sections and honest empty states (zero fabricated entities).
- Live local verification & Homepage Visual Design Preview for Owner approval.

## Milestone 2 — Sim Shepherds, Drivers Portal & Authentication
- Visual design preview & approval for **Sim Shepherds** (ACC, LMU, iRacing rosters & individual driver profiles).
- Visual design preview & approval for **Drivers Portal** (search, simulator filters, separate leaderboards).
- Full server-side **Steam OpenID 2.0** callback flow + **Discord OAuth2** linking (once credentials are added to `.env`).
- **AI Driver Portrait** upload & approval workflow (preserving original upload, preview/regenerate, explicit approval gate; modular provider adapter ready for chosen AI backend).

## Milestone 3 — Independent Directories (Partners, Collaborators, Sponsors)
- Dedicated visual design preview & approval for each directory independently:
  - **Partners** (business profiles, logos, banners, products/services, links).
  - **Collaborators** (creators, communities, teams, organisations).
  - **Sponsors** (dedicated sponsor profiles, campaign details, tiers).

## Milestone 4 — Racing System & Newsroom
- Visual design preview & approval for **Racing** (events, registration, entry lists, schedules, briefings, verified results, standings, past events).
- Visual design preview & approval for **News** (articles, categories, media/video, drafts, scheduled publishing, explicit-consent newsletter).

## Milestone 5 — ASRT Pit Stop (India Sim-Racing Deals) & Get in Touch
- Visual design preview & approval for **ASRT Pit Stop** (INR listings, authorised feeds/APIs/approved manual data, availability & last-checked timestamps across all 9 categories).
- Visual design preview & approval for **Get in Touch** (enhanced enquiry routing & public contact display).

## Milestone 6 — Private Owner Admin Control Centre
- Full non-technical **Visual Page Editor** (live text/heading/media/color/font editing, section add/hide/remove, drag-and-drop reordering, layout & animation controls, desktop/mobile preview).
- **Media Library** (upload, organise, replace, crop/optimise while preserving original uploads).
- Full **Content Management** across all directories, drivers, events, news, Pit Stop deals, navigation & socials.
- **Publishing Engine** (draft, preview, publish, scheduled publishing, undo/redo, version history & rollback).
- **Administration** (RBAC staff roles, audit log viewer, database backup & recovery tools).

## Milestone 7 — Future ARC Discord Bot & Modular AI Services
- Standalone **ARC Discord Bot** service connecting via scoped service tokens & signed webhooks.
- Modular **AI Driver Portrait** & **AI Content Assistance** services connected cleanly once provider choice is approved.
