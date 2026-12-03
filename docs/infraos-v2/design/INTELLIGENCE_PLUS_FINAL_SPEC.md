# INFRAOS V2 — Civic Atlas Intelligence Plus Pro: Final Design & Implementation Specification

**Date:** 2026-12-03  
**Design System:** Civic Atlas Enterprise — Intelligence Plus Pro (refinement on top of existing scoped tokens in `apps/web/src/styles/tokens.css`; zero global overrides on protected landing/auth pages).

---

## 1. Visual & Structural Architecture Delivered

- **Scoped Theme Architecture:** Light (`#F4F6F8` canvas, `#FFFFFF` surface, `#14202D` graphite sidebar, `#FF5B00` brand / `#B63D00` accessible accent text) and Dark (`[data-app-theme="dark"]`, `#0B1018` canvas, `#141C27` surface, `#0C1420` Obsidian sidebar, `#FF9A62` accent, `color-scheme: dark`). Verified `55/55` WCAG AA contrast checks (`contrast.test.ts`).
- **Application Shell & Navigation:** Expanded desktop sidebar `w-64` (`256px`) eliminates `Finance & Resourc...` truncation; single functional root skip link (`#main-content`); Socket.IO realtime status cleanly separated from REST API availability (`Realtime paused` / `Live updates`); duplicate `· INFRAOS · INFRAOS` page titles eliminated across 18 in-scope routes.
- **Copilot Global Launcher:** Harmonized with graphite sidebar tokens in light mode and `#1B2532` elevated surface in `[data-app-theme="dark"]` (`>10:1` contrast), and suppressed on `/copilot` full-page workspace to prevent competing chat surfaces.

## 2. Seven Distinctive Role & Record Compositions Delivered

| Workspace | File(s) | Primary Visual Anchor & Key Data Contract |
|---|---|---|
| **Project Overview — Project Studio** | `project-overview-client.tsx`, `project-record-tabs.tsx` | Compact identity header + grouped `More Actions ▾` menu; scrollable route `<nav>` (`<a>` + `aria-current="page"`) with `<`/`>` buttons; 3-metric Delivery Signal Strip (Reported vs Verified, Provisional PAID LKR, non-clamped **Planned Duration Elapsed** with `Beyond planned +X%`, `Xd past planned end`, and dynamic `As-of YYYY-MM-DD`); demoted `Place & Spatial Evidence`. |
| **Super Admin — Platform Intelligence Centre** | `super-dashboard.tsx`, `perspective-switcher.tsx` | Single-row perspective bar (`Signed in as Super Administrator`); 4-metric KPI strip; `7/5` real-DB `National Portfolio Distribution by Status` `BarChart` + `Priority Registration Queue`; `Governance & Oversight Shortcuts`; `Recent sensitive actions`; single honest `Service Health & Security Posture` (`Not instrumented` for uptime %). |
| **Gov Admin — National Portfolio Intelligence** | `gov-dashboard.tsx` | Org-scoped `8/4` strategic layout: portfolio status `BarChart`, `Portfolio Oversight Workspaces`, `Priority Decision Queue`, and recent portfolio activity (never unrestricted platform access). |
| **Project Manager — Project Delivery Command** | `pm-dashboard.tsx`, `pm-dashboard-container.tsx` | Delivery-focused `DeliveryTrackList` timeline anchor + `DecisionRail` + `OperationalRegister` + actionable empty state (`Create Draft Project`). |
| **Agency Officer — Coordination Intelligence** | `agency-dashboard.tsx` | `7/5` Work Request Pipeline `BarChart` + RoadSync Coordination & Conflict Queue (preserving partial-scan disclosures) + connected RoadSync/InfraMap/ProjectTrace shortcuts. |
| **Contractor — Delivery & Commitments** | `contractor-dashboard.tsx` | `7/5` Deliverable progress (`Submitted ≠ Verified`), upcoming commitments, and honest server-enforced empty state when unlinked (`MATCH_NONE`). |
| **Inspector — Field Intelligence Centre** | `inspector-dashboard.tsx` | Mobile-first `7/5` Field Inspection Agenda (48–52px touch targets) + Observed vs Reported verification comparison + recent field activity. |
