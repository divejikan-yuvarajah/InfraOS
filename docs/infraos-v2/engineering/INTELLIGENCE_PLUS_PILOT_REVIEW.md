# INFRAOS V2 — Civic Atlas Intelligence Plus Pro: Stage C Pilot Review

**Date:** 2026-12-03  
**Pilots Completed:**
1. **Project Overview — Project Studio** (`apps/web/src/components/projects/project-overview-client.tsx`, `project-record-tabs.tsx`, `apps/web/src/app/projects/[id]/overview/page.tsx`)
2. **Super Admin — Platform Intelligence Centre** (`apps/web/src/components/dashboard/super/super-dashboard.tsx`, `apps/web/src/components/dashboard/perspective-switcher.tsx`, `apps/web/src/components/projects/project-dashboard.tsx`)

**Status:** **MANDATORY PILOT APPROVAL CHECKPOINT — STOPPED BEFORE ROLLING OUT REMAINING 5 DASHBOARDS & STAGES D–E.**

---

## 1. Three-Way Comparison (Before → Approved Prototype → Implemented App)

### Pilot 1: Project Overview (Project Studio)
- **Before:** `docs/infraos-v2/evidence/intelligence-plus/before/07-project-overview-1440-light.png`
- **Approved Prototype:** `docs/infraos-v2/evidence/intelligence-plus/prototypes/07-project-overview-finalist-light-1440.png`
- **Implemented (Round 2 Refined):**
  - Light `1440×900`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-project-overview-1440-light.png`
  - Dark `1440×900`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-project-overview-1440-dark.png`
  - Tablet `768×1024`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-project-overview-768-light.png`
  - Mobile `390×844`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-project-overview-390-light.png`
- **Confirmed Improvements:**
  - Compact single identity header (`INF-ROAD-001`, status, type, revision, Lead Authority, Manager, planned dates, location) + 1 primary authorized CTA + accessible `More Actions ▾` menu (`Esc` & click-outside dismiss, role-gated `New Work Request`).
  - Route-based `<nav>` (`<a>` + `aria-current="page"`) with visible `<` / `>` scroll buttons and auto-reveal so `Finance` and `Risk` never clip silently.
  - 3-metric Delivery Signal Strip: Reported vs Verified physical progress (`75% reported · Verified 68%`), single consolidated Financial Disbursement (`14.11% Provisional PAID / LKR 850,000,000.00`), and non-clamped Schedule Elapsed (`187% · +87% Overdue · As-of 2026-12-03`, never using `updatedAt`).
  - Eliminated 4× duplicate physical progress and 3× duplicate budget blocks; demoted raw geometry metadata into `Place & Spatial Evidence` on the right column.

### Pilot 2: Super Admin (Platform Intelligence Centre)
- **Before:** `docs/infraos-v2/evidence/intelligence-plus/before/01-dashboard-super-admin-1440-light.png`
- **Approved Prototype:** `docs/infraos-v2/evidence/intelligence-plus/prototypes/01-super-admin-finalist-dark-1440.png`
- **Implemented (Round 2 Refined):**
  - Light `1440×900`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-super-admin-1440-light.png`
  - Dark `1440×900`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-super-admin-1440-dark.png`
  - Tablet `768×1024`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-super-admin-768-light.png`
  - Mobile `390×844`: `docs/infraos-v2/evidence/intelligence-plus/visual-refinement/pilot-super-admin-390-light.png`
- **Confirmed Improvements:**
  - Replaced generic `ProjectTrace dashboard` heading with **`Platform Intelligence Centre`** + `Platform Governance Scope` + primary `Pending registrations (2)` CTA.
  - Single-row compact `PerspectiveSwitcher` clearly displaying `Signed in as Super Administrator` without implying role impersonation.
  - 4-metric Administrative KPI Strip (`Pending registrations 2`, `Agencies 8`, `Staff accounts 11`, `Projects in Scope 26 · 3 delayed`) — zero duplicate health cards.
  - Asymmetric `7/5` analytical core: real-DB `National Portfolio Distribution by Status` Recharts `BarChart` (`Active 9`, `Delayed 3`, `On Hold 1`, `Pending Review 2`, `Completed 6`) + `Priority Registration Queue` + `Governance & Oversight Shortcuts` + `Recent sensitive actions` + single honest `Service Health & Security Posture` panel (`Historical Uptime %: Not instrumented`).
  - Gated `ProjectDashboard` top-level overview queries (`isOverviewMode`) to stop redundant API fetches when delegating to role dashboards.

---

## 2. Two Concrete Visual Critique & Refinement Rounds

| Round | Observed Issue in Real Screenshot | Concrete Code Fix | Round 2 Verification |
|---|---|---|---|
| **Round 1 → 2 (#1)** | `PerspectiveSwitcher` wrapped `Inspector` onto a second row at `1440px`, pushing primary content down ~44px (`implemented/pilot-super-admin-1440-light.png`). | Tightened `perspective-switcher.tsx` to `px-2.5 text-xs sm:min-h-8 gap-1` with `shrink-0` on signed-in label. | **Verified** — all 7 perspectives sit cleanly on 1 single row (`visual-refinement/pilot-super-admin-1440-light.png`). |
| **Round 1 → 2 (#2)** | Project Overview BarChart Y-axis labels truncated (`Financial (Provisional ...`, `Schedule (As-of 2026-12...`). | Shortened bar labels to `Physical (Reported)`, `Financial (Paid)`, `Schedule Elapsed` while preserving full `As-of` & `Provisional PAID` disclosure in `ChartCard` subtitle. | **Verified** — zero axis truncation (`visual-refinement/pilot-project-overview-1440-light.png`). |
| **Round 1 → 2 (#3)** | Browser title on `/projects/[id]/overview` rendered duplicate suffix `Project overview · INFRAOS · INFRAOS` (`pilot-ledger.json:75`). | Updated `apps/web/src/app/projects/[id]/overview/page.tsx` metadata `title` to `"Project overview"`. | **Verified** — clean single `· INFRAOS` suffix. |
| **Round 1 → 2 (#4)** | Round 1 capture toggled `.dark` class instead of INFRAOS's scoped `data-app-theme="dark"` attribute; verified real authenticated dark theme rendering. | Updated harness to `data-app-theme="dark"` matching `useAuthenticatedThemeRoot()`. | **Verified** — crisp Obsidian Navy dark surfaces on both pilots with zero protected-page leakage (`visual-refinement/*-dark.png`). |

---

## 3. Focused Automated Verification Results

| Gate | Status | Result |
|---|---|---|
| `npm run type-check:web` | **PASS** | `0` errors |
| `npm run type-check:api` | **PASS** | `0` errors |
| `npm run lint:api` | **PASS** | `0` errors, `0` warnings |
| Web Pilot ESLint (`6` modified files) | **PASS** | `0` errors, `0` warnings |
| `npm run test:web` (`role-dashboards.test.ts` + full `100` files) | **PASS** | `100/100` files, `673/673` tests passed (incl. `contrast.test.ts` `55/55`) |
| Backend Permission Regression (`documents-access`, `document-permissions`, `resource-scope`, `permission-authorization`) | **PASS** | `4/4` files, `15/15` tests passed |
| Demo Seed Idempotency & Reset (`seed.demo.test.ts`, `seed.core.test.ts`) | **PASS** | `2/2` files, `6/6` tests passed |
| Authenticated Pilot Chrome CDP (`1440` light/dark, `768`, `390`) | **PASS** | `8/8` captures, `0` console errors, `0` horizontal overflow, `skipLinks: 1` |

---

## 4. Known Limitations & Next Step (Awaiting Pilot Approval)

- Remaining 5 role dashboards (`Gov Admin`, `Project Manager`, `Agency Officer`, `Contractor`, `Inspector`) and Stage D modules have **not** been modified yet per the mandatory pilot checkpoint.
- In dark mode, the floating `Copilot` launcher button (bottom-right) currently inherits a light-surface pill in `visual-refinement/pilot-project-overview-1440-dark.png`; this will be harmonized during Stage D Copilot refinement.
- **STOP:** Please confirm pilot approval to proceed with the remaining 5 role dashboards, Stage D module enhancements, and Stage E final verification.
