# INFRAOS V2 — Civic Atlas Intelligence Plus Pro: Stage A Design Approval Report

**Date:** 2026-12-03  
**Repository Fingerprint:** Branch `feature/infraos-v2-phase07-release-readiness` · `HEAD d20bf6b` · `origin/main 797c2d3`  
**Stage:** **Stage A Complete — STOP FOR OWNER DESIGN APPROVAL**  
**Production Code Changes Made:** **Zero** (`apps/web/src/`, `apps/api/src/`, protected landing/auth pages, and owner-edited files untouched).  
**Git / Deployment Actions Taken:** **Zero** (no staging, committing, pushing, merging, tagging, or deploying).

---

## 1. Evidence-First Audit Highlights (Real Authenticated App Findings)

Captured against isolated local `MongoMemoryReplSet` (`127.0.0.1:4054`, zero Atlas contact) + Next.js webpack dev (`localhost:3054`) via Chrome CDP (`docs/infraos-v2/evidence/intelligence-plus/before/`):

1. **Sidebar Truncation (P2):** In `01-dashboard-super-admin-1440-light.png` and `03-dashboard-project-manager-1440.png`, navigation group label **`Finance & Resourc...`** truncates with ellipsis at `1440px` desktop.
2. **Generic Headings & Sparse Space (P2):** Super Admin dashboard displays generic **`ProjectTrace dashboard`** instead of role-specific **`Platform Intelligence Centre`**, lacks agency/portfolio analytics, and shows **`Recent sensitive actions 0 — No recent activity.`**
3. **PM Dashboard Empty Root Cause Proven (P1 Seed/Assignment, NOT Auth):** `03-dashboard-project-manager-1440.png` renders `No projects are stored in this scope` because `DEMO_MINISTRY` (`agency[0]`) has `0` seeded projects and all 16 non-risk projects set `managerId` to the non-login fixture user. Authorization is intact and must NOT be relaxed; Stage B assigns interactive showcase PM/Inspector accounts properly.
4. **Topbar `● Offline` Indicator Clarification:** `● Offline` reflects the Socket.IO realtime channel (not API downtime — `/api/v1/health` is `Responding`), while `● AI unavailable` honestly reflects FastAPI not running locally.
5. **Project Overview P1 Defects (`project-overview-client.tsx` & `project-record-tabs.tsx`):**
   - Schedule elapsed % uses `project.updatedAt` instead of an explicit As-Of date and silently clamps `>100%` overruns.
   - Physical progress is duplicated **4×**, budget **3×**, raw geometry metadata occupies KPI slot #2, 7 ungrouped header actions appear (several un-gated by role), and right-hand tabs (`Finance`, `Risk`) clip silently with `no-scrollbar`.
6. **Three Genuine P1 Backend Permission/Scope Bugs Audited (`SUPER_ADMIN_PERMISSION_AUDIT.md`):**
   - `document-access.ts:34,72-76`: `SUPER_ADMIN` omitted from `STAFF_ADMIN`, blocking reads/restore/delete on others' `DRAFT`/`ARCHIVED`/`SENSITIVE` documents.
   - `resource-scope.ts:400,424-429`: legacy `readCoordination` returns `403` for `SUPER_ADMIN` and `readCitizenIssue` returns `MATCH_NONE` for `SUPER_ADMIN`/`GOV_ADMIN`.
   - `issue.service.ts:14-23`: `GOV_ADMIN` (`scope.kind === "agencies"`) falls through to empty filter, seeing `0` citizen issues.
7. **Seed Bugs Audited (`DEMO_SEED_COVERAGE_MATRIX.md`):**
   - `seed-phase11-demo.ts:15-17` looks up `"RDA"`/`"NWSDB"`/`"CEB"` instead of `"DEMO_RDA"`/`"DEMO_WATER"`/`"DEMO_ELEC"`.
   - `0` projects in `SUBMITTED`/`UNDER_REVIEW` (`/projects/reviews` empty), `0` `CoordinationRequest`s, only `1` `ConflictRecord` (dangling `bId`), and `0` Batch 11 risk runs.
8. **Route Count Reconciled (`INTELLIGENCE_PLUS_ROUTE_MATRIX.md`):** `129` `page.tsx` files (`104` static + `25` dynamic) = `79` private + `15` auth (PROTECTED) + `30` public + `5` `/dev/*`.

---

## 2. Original Prototype Alternatives & Honest 100-Point Rubric Evaluation

Interactive HTML studio: [`intelligence-plus-studio.html`](file:///c:/Users/ASUS/Desktop/InfraOS/InfraOS/docs/infraos-v2/evidence/intelligence-plus/prototypes/intelligence-plus-studio.html) (unmistakably labeled synthetic sample state, outside production routes, with working filter chips, `EvidenceLens` drawer, scrollable tabs, Data Table toggle, and Light/Dark toggle). All **7 selected finalists** rendered in **Light Desktop (1440×900)**, **Dark Desktop (1440×900)**, and **Mobile (390×844)** (22 PNGs in `evidence/intelligence-plus/prototypes/`).

> **Note:** Scores below are **Stage A Prototype Design Evaluations** only. Implemented production quality will be scored separately in Stage E against real authenticated browser captures.

| # | Workspace | Selected Option A (Finalist) | Option B (Alternative) | Fit (/25) | Visual (/20) | Hier (/15) | Inter (/15) | Data (/10) | A11y (/10) | Perf (/5) | **Opt A Total** | **Opt B Total** | Why Option A Selected |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | **Super Admin — Platform Intelligence Centre** | 7/5 Agency Distribution + Governance Queue + Audit | 3-Col Telemetry Matrix | 23 | 18 | 14 | 13 | 9 | 9 | 5 | **91/100** | 76/100 | Surfaces pending registrations & agency distribution above the fold at 1280/1440px |
| 2 | **Gov Admin — National Portfolio Intelligence** | 8/4 Stacked Agency Status + Urgent Decisions + Fiscal | Split-Card Summary | 23 | 18 | 14 | 13 | 9 | 9 | 4 | **90/100** | 77/100 | Immediately answers "Where is delivery at risk?" without duplicating fiscal cards |
| 3 | **Project Manager — Project Delivery Command** | 8/4 ScheduleRibbon Tracks + Next Actions + Register | Kanban-by-Phase | 23 | 18 | 13 | 14 | 9 | 9 | 5 | **91/100** | 74/100 | Preserves schedule dates & verified-vs-reported comparison; Kanban clips at 1280px |
| 4 | **Agency Officer — Coordination Intelligence** | 7/5 Work-Request Pipeline + Conflict Severity + Queue | Map-First Split Feed | 22 | 18 | 13 | 13 | 9 | 9 | 5 | **89/100** | 78/100 | Avoids heavy MapLibre boot on dashboard landing while connecting works to conflicts |
| 5 | **Contractor — Delivery & Commitments** | 7/5 Commitment Hero + Deliverables + Evidence Drawer | Compact Table-Only | 22 | 17 | 13 | 13 | 9 | 9 | 5 | **88/100** | 75/100 | Highlights upcoming deadlines & honest `MATCH_NONE` state when unlinked |
| 6 | **Inspector — Field Intelligence Centre** | Mobile-First Agenda + Due/Overdue + Observed vs Verified | Desktop Calendar Grid | 23 | 17 | 13 | 14 | 9 | 10 | 5 | **91/100** | 71/100 | Purpose-built for 390px/320px field tablets/phones with 44–48px touch targets |
| 7 | **Project Overview — Project Studio (Priority)** | Compact Identity + Scrollable Tabs + 3-Metric Band + 8/4 ScheduleRibbon | Dual-Column Report | 24 | 19 | 14 | 14 | 10 | 9 | 5 | **95/100** | 79/100 | Eliminates 4× progress duplication, fixes `updatedAt` & overrun clamping, demotes geometry |

---

## 3. Controlled Stage B–E Implementation Roadmap (Pending Approval)

- **Stage B (Foundation, Shell, Permissions & Seeds):** Refine sidebar/topbar (`Finance & Resources` no-truncation, role-vs-perspective clarity), fix the 3 P1 permission bugs (`document-access.ts`, `resource-scope.ts`, `issue.service.ts`) with positive/negative `SUPER_ADMIN` tests, and expand idempotent demo seeds (`seed-phase11-demo.ts` fix, `SUBMITTED`/`UNDER_REVIEW` projects, real `ConflictRecord`s, `CoordinationRequest`s, Batch 11 risk runs, audit diversity).
- **Stage C (Pilot → All 6 Dashboards + Project Studio):** Implement **Project Overview (Project Studio)** + **Super Admin** as pilots with 2 visual critique rounds; proceed to remaining 5 role dashboards only after pilot passes.
- **Stage D (All Remaining Module Families):** Sequential upgrades across RoadSync 3-Pane Lab, InfraMap (`ResizeObserver` + bottom sheet), Finance, Contractors, Inspections, Assets/Maintenance, DocTrace, Risk, Copilot, Governance/Audit, Inbox/Settings, and Civic Connect (GOV.UK Check-Answers).
- **Stage E (Full Verification & Release Gate):** Authenticated 6-role E2E, `1920/1440/1280/768/390/320px`, light/dark, EN/SI/TA, full test/lint/build/audit suites, protected-page regression check — then **STOP** for final Git/release approval.

---

## 4. STOP — Owner Design Approval Decisions Requested

Please confirm approval to proceed to **Stage B** and indicate your preference on the two open decisions:

1. **Design Finalists (7 Option A Compositions + Token & Component Specs):** Approve Option A finalists for all 6 role dashboards, Project Studio, and priority module compositions?
2. **`SUPER_ADMIN` Optional Operational Grants (`SUPER_ADMIN_PERMISSION_AUDIT.md` §3):**
   - **Recommended:** Fix the 3 genuine P1 bugs (`document-access.ts`, `resource-scope.ts`, `issue.service.ts`) while keeping operational mutations (`project.delete`, `milestone.delete`, `roadsync.work_request.cancel`, `document.update`/`restrict`, `inspection.assign`, `asset.conversion.approve`) omitted from `SUPER_ADMIN` to preserve governance/operations separation.
3. **Vercel Web Interface Guidelines Skill (`vercel-labs/web-interface-guidelines`):**
   - **Recommended:** Apply extracted rules directly via our Component Specification without running external `npx skills add` install scripts.
