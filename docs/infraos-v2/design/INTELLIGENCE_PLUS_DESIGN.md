# INFRAOS V2 — Civic Atlas Intelligence Plus Pro: Design Specification

**Date:** 2026-12-03  
**Status:** Stage A Proposed Design Refinement (STOP for Owner Approval before any production CSS/component edits)  
**Scope:** Refinement on top of the existing `Civic Atlas Enterprise` scoped semantic token system (`apps/web/src/styles/tokens.css`). Protected landing and authentication routes (`/`, `/login`, `/signup`, `/register`, `/forgot-password`, `/reset-password`, and `/si/*`, `/ta/*` equivalents) remain completely untouched.

---

## 1. Visual Identity & Scoped Token Mapping

Maps directly onto existing semantic variables in `apps/web/src/styles/tokens.css` (zero global overrides on protected routes; all token pairs must pass `apps/web/src/lib/design/contrast.test.ts` WCAG 2.2 AA `≥4.5:1` text / `≥3:1` UI):

| Token Role | Existing Semantic Variable | Light Theme | Dark Theme | Contrast & Usage Rule |
|---|---|---:|---:|---|
| **Canvas** | `--surface-canvas` | `#F4F6F8` | `#0B1018` | Calm cool-neutral analytical canvas |
| **Main Surface** | `--surface-primary` | `#FFFFFF` | `#141C27` | Primary cards, registers, drawers (`1px` hairline border, minimal shadow) |
| **Secondary Surface** | `--surface-secondary` | `#F0F3F6` | `#1B2532` | Metric wells, table headers, subtle grouped strips |
| **Sidebar Surface** | `--shell-sidebar-bg` | `#14202D` | `#0C1420` | Deep Civic Atlas Graphite (light) / Obsidian Navy (dark); preserves existing variable |
| **Main Text** | `--text-primary` | `#14202D` | `#F1F5F9` | `>14:1` contrast against primary surface |
| **Secondary Text** | `--text-secondary` | `#526071` | `#AAB8C9` | `≥5.5:1` contrast for metadata, captions, axis ticks |
| **Hairline Border** | `--border-subtle` | `#DCE3EA` | `#2D3948` | `1px` crisp dividers; no heavy drop shadows |
| **Brand Signal** | `--brand-primary` | `#FF5B00` | `#FF9A62` | Brand mark, active sidebar indicator bar, focus accent (NOT raw light-mode text) |
| **Accessible Accent Text** | `--brand-text` | `#B63D00` | `#FF9A62` | `≥4.5:1` WCAG AA text on white/canvas; filled CTA buttons use `#C94300` with `#FFFFFF` or dark ink on `#FF9A62` |

### Status & Analytical Series Discipline
- **Status Colors:** Semantic only (`#0F766E` / `#2DD4BF` Verified/On-Track, `#B45309` / `#FBBF24` Pending/Warning, `#B91C1C` / `#F87171` Overdue/Critical/Risk, `#1D4ED8` / `#60A5FA` Active/In-Progress). Always paired with an icon and text label (never color alone).
- **Analytical Chart Series (`--chart-1..6`):** Blue (`#1D4ED8`), Teal (`#0F766E`), Brand Amber-Orange (`#D95700`), Violet (`#6D28D9`), Ochre (`#A16207`), Slate (`#475569`). Risk red is reserved **exclusively** for critical/overdue/overrun states.
- **Native Browser UI (`dark-mode` guidance):** Set `:root { color-scheme: light dark; }` (or explicit `light`/`dark` class sync) so scrollbars, form controls, and native pickers match active theme cleanly without FOUC.

---

## 2. Typography & Fluid Scale

- **UI Sans:** `Public Sans` with existing `Noto Sans Sinhala` and `Noto Sans Tamil` fallback stack.
- **Technical Mono:** `Geist Mono` exclusively for IDs (`INF-ROAD-001`, `RSC-2026-900001`), LKR currency amounts, percentages, dates, and coordinates (`font-variant-numeric: tabular-nums`).
- **Scale:**
  - Page Titles: `26px–30px` (`line-height: 1.2`, `letter-spacing: -0.02em`, `font-weight: 700`)
  - Section Titles: `16px–18px` (`line-height: 1.4`, `font-weight: 600`)
  - Body Copy: `14px–15px` (`line-height: 1.5`)
  - Metadata / Labels: `12px–13px` (`line-height: 1.4`; avoid shouting all-caps micro-labels `<11px`)
  - Hero Metrics: `28px–34px` (`tabular-nums`, tight tracking)

---

## 3. Structural Grid, Shell & Adaptive Density

- **Desktop (1440px / 1920px):** 12-column grid (`24px` outer padding, `16px–20px` gutters), asymmetric primary splits (`7/5` or `8/4`) with `minmax(0, 1fr)` and `min-w-0` on `<main>` and all nested grids so zero horizontal clipping can ever occur.
- **Tablet (768px–1024px):** 8-column grid (`16px` padding), collapsible sidebar drawer.
- **Mobile (390px & 320px reflow):** 4-column stacked grid (`12px–16px` margins), `≥44px` touch targets on all primary actions, zero page-level horizontal scroll.
- **Sidebar (`256px` expanded / `64px` collapsed):** Graphite `#14202D` / `#0C1420`, grouped by operational task (`Workspace`, `Projects & Spatial`, `Finance & Resources`, `Evidence & AI`, `Governance`), auto-expanded active group, zero truncated labels (wrap or accessible tooltip when collapsed), left `3px` orange active indicator + high-contrast active text.
- **Topbar (`56px` height):** Compact breadcrumbs, `Ctrl+K` command search trigger, discreet live service/AI indicator pill, consolidated language/theme/account controls, and clear separation between **actual signed-in role** and **viewed dashboard perspective** (never impersonating).

---

## 4. Six Role Dashboards & Project Studio — Architectural Summary

| Workspace | Signature Above-the-Fold Composition (1440×900) | Key Structural Upgrade vs Current App |
|---|---|---|
| **Super Admin — Platform Intelligence Centre** | Compact platform context + 4 signal metrics + **7/5** Agency/Role Distribution `BarChart` & Governance Review Queue + lower Audit Chronology & Health strip | Replaces generic card wall with platform-level oversight + live registration/audit chronology |
| **Government Admin — National Portfolio Intelligence** | Portfolio scope + 4 executive indicators + **8/4** Stacked Portfolio Status by Agency & Urgent Decision Queue + Fiscal/Risk/Spatial lower band | Surfaces overdue/pending approvals & agency bottlenecks immediately above the fold |
| **Project Manager — Project Delivery Command** | Delivery context + 4 milestone/verified indicators + **8/4** `ScheduleRibbon` Milestone Tracks & Next Actions + Scoped Register | Replaces empty/generic view with assigned milestone tracks & honest zero-assignment guidance |
| **Agency Officer — Coordination Intelligence** | Agency responsibility header + 4 spatial/work indicators + **7/5** Work-Request Pipeline `BarChart` & Conflict Severity `DonutChart` + Coordination Queue | Connects RoadSync work requests directly to active spatial conflicts |
| **Contractor — Delivery & Commitments** | Assigned project hero strip + **7/5** Upcoming Milestone Deliverables & Evidence Submission Queue + Authorized Payment Status | Purpose-built contractor commitment view with honest `MATCH_NONE` empty state when unlinked |
| **Inspector — Field Intelligence Centre** | Mobile-first agenda header + Due/Overdue/Verified counts + **7/5** Inspection Schedule & Observed-vs-Verified Chart + Field Evidence Queue | Prioritizes today's field queue with 44–48px mobile tap targets |
| **Project Overview — Project Studio (Top Priority)** | Single compact Identity Header + 1 Primary Action + Overflow Menu + Persistent Scrollable Tab Bar (`aria-selected` + fade affordance) + **3-Metric Top Band** (Reported vs Verified, Provisional Financial LKR, Non-Clamped Schedule As-Of) + **8/4** Delivery Track & Risk/Actions + Lower Connected Records & Spatial Preview | Fixes `updatedAt` schedule bug, removes 4× duplicate progress & 3× duplicate budget blocks, demotes raw geometry metadata, eliminates tab clipping |
