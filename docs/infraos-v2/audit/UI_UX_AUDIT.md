# INFRAOS V2 — UI/UX Quality Assessment & Audit

> **Phase:** 01 (Task 02.5) | **Date:** 2026-12-02  
> **Honesty Notice:** Scores below are **provisional source-and-architecture scores** grounded in direct code, CSS, token, and test inspection. Live browser visual scoring is **BLOCKED / UNVERIFIED** in this session because `chrome_devtools` MCP was not connected (zero screenshots fabricated). Re-verify scores once baseline screenshots are captured.

## 1. Provisional Module-Level Quality Scores (0–10)

| Module | Provisional Score | Evidence-Backed Strengths | Concrete UI/UX & Styling Problems Found |
|---|---:|---|---|
| **App Shell & Navigation** | **7.5 / 10** | Clean Phase 2 `components/shell/`, WCAG AA contrast, `ThemeSwitch` (Light/Dark/System), `LocaleSwitch`, `Ctrl+K` palette, mobile drawer | `RouteAccessGuard` leaks `mission-control*.css` globally; RoadSync puts 6 items in sidebar; `global-command-palette.tsx` is a 944-line monolith; dark graphite sidebar clashes with quiet-light enterprise goal. |
| **Role Dashboards (6 Roles)** | **7.5 / 10** | Shared `dashboard-layout.tsx`, `kpi-row.tsx`, `action-queue.tsx`, `data-freshness.tsx`, 30 passing tests | Visual polish still inherits legacy `mission-control-dashboard.css` rules; needs consistent 8/4 decision layout and verified cross-locale SI/TA wrapping. |
| **Projects (14 Routes)** | **6.5 / 10** | Complete lifecycle workflows, 11 project sub-tabs, real API integration | Mixed `site-plan.css` + `site-plan-projects.css` + `site-plan-legacy.css` alongside Tailwind v4; `project-milestones-client.tsx` (692 lines) and `project-dashboard.tsx` (652 lines) are dense monoliths; `/projects/[id]/overview` is heaviest route (607.3 KB gzipped). |
| **RoadSync (12 Routes)** | **6.0 / 10** | Rich conflict detection, advisor, lab, coordination, `PartialScanBanner` added in Phase 6 | 8 separate `mission-control-roadsync*.css` files (~125 KB) create bespoke micro-styles; 6 sidebar entries add nav noise; dark-only floating HUD chrome inconsistent with workspace light/dark toggle. |
| **InfraMap GIS** | **6.5 / 10** | MapLibre vector/GeoJSON layers, agency scoping | 31 KB `mission-control-inframap.css` + 724-line `inframap-workspace.tsx`; heavy route (540.7 KB); needs clean ArcGIS Calcite-style 280px/360px collapsible rails and mobile bottom sheet. |
| **Finance** | **7.0 / 10** | Exact minor-unit LKR, maker-checker gates, Phase 4b reskin, Phase 5b table polish | Still loads legacy `finance.css` (9 KB); transaction detail needs Stripe-style inspector drawer consistency. |
| **Inspections & Assets** | **6.5 / 10** | GPS + camera capture, verification workflow, asset conversion gates | Legacy `inspections.css` (20.5 KB) and `assets.css` (8.8 KB) overlap with Tailwind primitives; field checklist mobile density needs WCAG 2.5.8 44px touch audit. |
| **Contractors** | **6.0 / 10** | Full CRUD, assignments, performance views | Legacy `contractors.css` (17.9 KB); `/contractors/[id]/edit` (602.6 KB) and `/contractors/[id]` (579 KB) are 2nd and 3rd heaviest routes in the app. |
| **Documents & AI Copilot** | **6.5 / 10** | Upload/versioning, RAG citations, fail-closed AI governance, `/ai/about` | 4 separate legacy CSS files (`doctrace*.css`, `ai-copilot.css`); `copilot-provider.tsx` (503 lines); Copilot needs unified contextual side-panel UX. |
| **Risk Intelligence** | **7.0 / 10** | Evidence-backed factors, `SourceAvailabilityBanner`, Recharts integration | Modal overlays still use custom backdrop divs instead of unified Radix `Dialog`/`Sheet` primitives. |
| **Administration (8 Routes)** | **6.0 / 10** | Strict `SUPER_ADMIN`/`GOV_ADMIN` gates, server-filtered audit logs | Largest admin monoliths (`admin-agencies` 940 lines, `admin-users` 830, `admin-registrations` 800, `admin-roles` 510); residual custom badge classes in `admin-registrations`. |
| **Profile & Settings** | **6.5 / 10** | `ThemeSwitch`, density, reduced motion, locale persistence | `profile-page-client.tsx` is a 945-line monolith mixing profile, security, and preferences with legacy Material-style class names (`bg-surface-container-low`, `text-on-surface-variant`). |
| **Citizen Portal (8 Routes)** | **6.0 / 10** | Public allowlist, map, report wizard, tracking | `public-portal-client.tsx` is the largest non-landing file (1,133 lines); needs GOV.UK-style error summaries, review/confirm step, and clean mobile hierarchy. |

## 2. Highest-Impact Visual & Usability Problems
1. **Four competing CSS layers** (`tokens.css`/Tailwind v4 vs `mission-control*.css` vs `site-plan*.css` vs `civic-atlas-command.css`) cause inconsistent spacing, radii, and colors across modules.
2. **Global CSS cascade leak** from `route-access-guard.tsx` importing `mission-control*.css`.
3. **Oversized page monoliths (700–1,133 lines)** make UI consistency and testing brittle and inflate route JS bundles (`520–607 KB`).
4. **Navigation clutter** from 6 RoadSync sidebar items instead of contextual in-page tabs.
5. **Unverified SI/TA visual wrapping** and incomplete native translations on newly added strings (e.g., `PartialScanBanner` body).
