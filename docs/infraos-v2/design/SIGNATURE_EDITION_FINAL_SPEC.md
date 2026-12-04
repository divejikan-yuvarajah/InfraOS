# INFRAOS V2 — Civic Atlas Intelligence Plus Pro: Signature Edition Final Specification

**Date:** 2026-12-04  
**Design System:** Civic Atlas Enterprise — Intelligence Plus Pro (Signature Edition)  
**Theme Mode:** Light-Only Enterprise (per explicit owner directive on `2026-12-03` to remove dark mode)

---

## 1. Signature Visual Identity (Light-Only Semantic Tokens)

All authenticated workspace tokens are scoped strictly to `[data-app-shell]` in `apps/web/src/styles/tokens.css`, keeping public landing and auth pages untouched:
- **Brand & Accessible Orange:** `#FF5B00` (`--infra-orange`) and `#B63D00` (`--infra-orange-text`, `--shell-focus-on-canvas`, WCAG AA `>= 4.5:1`)
- **Navigation Rail:** Deep Civic Graphite (`#14202D`, `--shell-sidebar-bg`) fixed `256px` (`w-64`) sidebar with crisp warm-white text, warm orange active indicator, and clean footer identity block (`Sign out` + `Collapse sidebar`).
- **Workspace Surfaces & Borders:** Application canvas `#F4F6F8` (`--background`), primary surface `#FFFFFF` (`--surface`), secondary surface `#FAFBFD` (`--surface-secondary`), subtle border `#DCE3EA` (`--border`).
- **Analytical Accents (all verified `>= 4.5:1` WCAG AA on `#FFFFFF`):** Analytical blue `#2563A6` (`--analytical-blue`), Emerald `#168568` (`--analytical-emerald`), Intelligence violet `#7454B8` (`--intelligence-violet`).
- **Typography & Numeric Precision:** Inter/Geist sans-serif headings paired with tabular monospace (`font-mono tabular-nums`) for all LKR currency figures, percentages, KPI counts, and record codes (`INF-REV-001`, `RSC-2026-900001`). Single-line LKR scaling (`text-xl xl:text-[22px]`) prevents numeral wrapping at `1440px`.
- **Provisional & Governance Disclosures:** Every financial, progress, and AI metric displays its exact database source scope (`AGENCY READ SCOPE`, `PLATFORM READ SCOPE`, `ASSIGNED RECORDS ONLY`) and provisional or advisory notices (`Stored PAID records, not a bank settlement`, `Grounded · Human Review Required`).

---

## 2. Signature Edition Architectural & UX Enhancements

### 2.1 Genuine Full-Page AI Copilot Workspace (`/copilot`)
- **Single-State Architecture:** `CopilotProvider` exposes a typed `workspace: CopilotWorkspaceBinding` directly to `CopilotPageClient`, eliminating duplicate conversation state and suppressing both the floating `<CopilotLauncher />` button and `<CopilotPanel />` overlay dialog whenever `route.startsWith("/copilot")`.
- **Three-Region Desktop Layout (`lg:grid-cols-12`):**
  1. **Left Rail (`lg:col-span-3`):** `New Conversation` primary CTA and persisted `Recent Threads` list with per-thread delete controls.
  2. **Center Canvas (`lg:col-span-6` / `lg:col-span-9` when inspector collapsed):** Mode switcher (`Conversation`, `Quick Facts`, `Doc Q&A`), server scope indicator, graceful `UnavailableState` / `LimitBanner` handling, `MessageList`, and anchored `CopilotComposer`.
  3. **Right Inspector (`lg:col-span-3`, collapsible):** `Citations & Grounding` rail rendering validated internal record links (`isSafeInternalLink`) from `turn.sources` plus explicit `Authorized Scope Only` and `Advisory Only` governance cards.

### 2.2 Role-Scoped Dashboard Routing (`project-dashboard.tsx`)
- Gated `fetchProjectDashboard` (`GET /api/v1/projects/dashboard`, requiring `project.dashboard.read`) strictly to `CIVIC_COMMAND` overview mode.
- Role-specific dashboards (`SuperDashboard`, `GovDashboard`, `AgencyDashboard`, `PmDashboardContainer`, `ContractorDashboard`, `InspectorDashboard`) render immediately upon session resolution and query only their own authorized backend endpoints — fixing the `INSPECTOR` `/dashboard` `403 Forbidden` blocker and eliminating redundant overview requests on every role dashboard load.

### 2.3 Preserved Platform Standards
- **Multilingual Support:** `EN`, `සිංහල`, `தமிழ்` workspace switcher preserved in header across all authenticated pages.
- **Protected Routes:** Landing (`/`, `/si`, `/ta`) and authentication (`/login`, `/signup`, `/register`, `/forgot-password`, `/reset-password`) pages remain completely untouched.
- **Authorization & Rate Limiting:** Zero backend permission relaxations, zero rate-limit weakening, zero MongoDB Atlas contact during local verification.

## Contractor Delivery & Commitments Workspace
Composition: context bar, five-signal strip, 8/4 split (delivery register | action queue), 7/5 split (timeline | financial summary), two distribution panels. Unavailable data (submissions, payments) shows an explicit "not available" state, never zero. Visual system unchanged (graphite sidebar, orange brand, existing chart tokens).
