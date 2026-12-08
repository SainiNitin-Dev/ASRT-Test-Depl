# ASRT Platform — Motorsport Design System

## 1. Visual Direction

ASRT's visual language draws inspiration from international endurance and GT motorsport telemetry interfaces (WEC, IMSA, Formula 1 broadcast engineering) — engineered precision rather than generic gaming neon.

### Core Palette (All Owner-Configurable via CSS Variables)
| Token | Default Value | Usage |
| :--- | :--- | :--- |
| `--asrt-bg` | `#07080A` | Primary cinematic obsidian canvas |
| `--asrt-surface` | `#101216` | Elevated carbon cards and section surfaces |
| `--asrt-surface-elevated` | `#171A21` | Interactive cards, dropdowns, modals |
| `--asrt-border` | `rgba(255, 255, 255, 0.08)` | Hairline structural borders |
| `--asrt-accent` | `#E10600` | Championship racing red (primary CTA, telemetry markers, live indicators) |
| `--asrt-accent-hover` | `#FF1E17` | Hover/active crimson state |
| `--asrt-text` | `#F5F7FA` | High-contrast primary white text |
| `--asrt-text-muted` | `#9CA3AF` | Secondary technical labels & body copy |

All tokens are hydrated from `/api/v1/cms/site-config` so the Owner Control Centre can customize colors, typography, and brand assets without touching code.

### Typography
- **Display / Headings (`--font-display`):** `Barlow Condensed` (700/800, crisp motorsport stencil proportions, uppercase track headers & kinetic headlines).
- **Body / UI (`--font-body`):** `Plus Jakarta Sans` (clean, legible editorial & dashboard UI).
- **Telemetry / Data (`--font-mono`):** `JetBrains Mono` (lap metrics, INR prices, simulator codes, verification badges, timestamps).

### Motion & Accessibility
- Smooth, weighted Framer Motion transitions (`cubic-bezier(0.22, 1, 0.36, 1)`) — fast start, authoritative settle.
- Full `prefers-reduced-motion` support across both Framer Motion and the Three.js hero telemetry canvas (automatically disables continuous animation and renders a clean static frame).
- High-contrast text ratios (WCAG AA+), visible keyboard focus rings, semantic HTML landmarks, and responsive desktop/tablet/mobile grids.

### Placeholder Asset Governance
- Every temporary visual or media slot is explicitly marked as a configurable placeholder asset (e.g., `ASRT Temporary Brand Mark — Replaceable in Owner Media Library`) until official ASRT brand photography, videos, and logos are uploaded.
