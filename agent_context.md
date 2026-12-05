# INFRAOS — Comprehensive Project & Engineering Context (`agent_context.md`)

> **Purpose of this file:** This document is a complete onboarding blueprint for any AI coding agent, technical collaborator, or reviewer joining the **INFRAOS** project. Every architectural detail, module inventory, security rule, Git state, verification result, and caveat below reflects the live codebase and Git repository at [`https://github.com/divejikan-yuvarajah/InfraOS.git`](https://github.com/divejikan-yuvarajah/InfraOS.git).

> **Academic & Synthetic Data Notice:** INFRAOS is an academic and portfolio engineering project developed by the INFRAOS Development Team (South Eastern University of Sri Lanka). All seeded organizations, budgets, geospatial coordinates, contractors, citizen reports, and PDF/DOCX documents are **synthetic demonstration fixtures**. INFRAOS is not an official government system and demo data must never be represented as official Sri Lankan government data.

---

## 1. The Core Project Idea & Problem Statement

### The Real-World Problem
National and municipal infrastructure is built and maintained by independent statutory agencies (road authorities, water boards, electricity utilities, telecom providers, drainage agencies, and local councils) that typically operate in isolated silos. Without shared visibility into each other's geographic footprints and execution timelines, an agency frequently resurfaces a highway or arterial road only for a water or telecom utility to excavate the exact same corridor weeks later—causing wasted public funds, duplicated civil works, chronic traffic disruption, and citizen frustration.

### The INFRAOS Solution
**INFRAOS** (*National Infrastructure Intelligence & Coordination Platform — "The Operating System for National Infrastructure"*) unifies **spatial GIS awareness, project lifecycle management, automated spatial-temporal conflict detection, inter-agency coordination, field inspection verification, financial maker-checker governance, statutory asset handovers, document RAG intelligence, and public citizen transparency** inside a single multi-role operating system tailored for Sri Lanka.

### Core End-to-End Operational Loop
```text
Create Capital Project (ProjectTrace)
  → Map GeoJSON Corridor / Facility (InfraMap)
  → Submit Planned Road/Utility Work Request (RoadSync)
  → Automated 2D Spatial + Schedule Clash Detection (Conflict Engine)
  → Inter-Agency Coordination Thread & Scenario Simulation
  → Formal Conflict Resolution & Ledger
  → Milestone Tracking & Physical/Financial Progress Curves
  → GPS-Tagged Field Inspection Verification (Inspections & Evidence)
  → Dual-Control Budget & Disbursement Governance (Finance Maker-Checker)
  → Project-to-Asset Handover & Health Passport (Assets & Maintenance)
  → Public Transparency Portal & Citizen Issue Routing (Citizen Portal)
  → Grounded Document Intelligence & Copilot (DocTrace + AI Service + Qdrant)
```

### Non-Negotiable Engineering Principles
1. **Truthful Data Only:** Never fabricate metrics, completion percentages, trends, or "live" indicators. If a service (such as the external LLM or tile server) or data slice is unavailable, surface an honest `"unavailable"` state. Contractor-reported 100% progress is not treated as officially verified without inspection sign-off, and financial totals remain provisional unless ledger-verified.
2. **Server-Side Authority:** Authentication, RBAC permissions, agency/project scoping, segregation of duties (maker-checker), and immutable audit logging are enforced exclusively inside the Express API (`apps/api`). Hiding UI buttons on the frontend is strictly UX convenience, never security.
3. **Privacy & Storage Isolation:** Uploaded documents and inspection photos never live in unencrypted document payloads or leak storage endpoint URLs to the browser. All uploads undergo strict MIME + magic-byte validation and stream through authorized API endpoints.
4. **No Atlas / Production Contamination:** Tests, E2E verification, and synthetic demo seeding must only run against local MongoDB or isolated `MongoMemoryReplSet`—never against a production/shared MongoDB Atlas cluster.

---

## 2. Git Repository Analysis & Current Workspace Snapshot

| Attribute | Verified Value |
|---|---|
| **Remote (`origin`)** | `https://github.com/divejikan-yuvarajah/InfraOS.git` |
| **Primary Branches** | `main` (submission), `development` (integration), plus feature branches |
| **Current Active Branch** | `feature/infraos-v2-phase07-release-readiness` (synced with `origin/feature/infraos-v2-phase07-release-readiness`) |
| **Baseline Release Tag** | `v2.0.0-buildathon-baseline` at commit `cd9d751` |
| **Current `HEAD` Commit** | `c10cf55` — `feat(seed): expand Sri Lanka multi-sector demo data and PDF/DOCX corpus` |

### Recent Milestone Commits on `feature/infraos-v2-phase07-release-readiness`
- `c10cf55` — Expanded multi-sector Sri Lanka synthetic seed data (`seed-sectors.ts`), real DOCX/PDF builders (`office-files.ts`), and 43-document DocTrace/AI corpus (`seed-documents.ts`).
- `cd9d751` — Finalized Civic Atlas Signature Edition Buildathon Baseline (`v2.0.0-buildathon-baseline`).
- `a8eb9e7` — Buildathon baseline freeze documentation & readiness verification.
- `5fa7e2c` — Contractor payment visibility scope (`contractor.payment.read`), Sinhala/Tamil workspace localization polish, and UI fixes.
- `6fa3469` & `bb225ed` — Contractor identity linking, scoped contractor delivery workspace, organization membership panel, and admin API.
- `5a84548` — Signature Edition full-page Copilot (`/copilot`), Inspector dashboard gate, and RoadSync conflict severity band fixes.
- `85921ab` — Removed dark mode toggle and enforced **Light-Only Civic Atlas Signature Edition** styling.
- `237e33c` & `9efb211` — Intelligence Plus Pro dashboards across all 6 staff roles, schedule semantics, and Project Studio refinements.
- `5cca6ad` — Remediated `SUPER_ADMIN`/`GOV_ADMIN` scope edge cases and expanded idempotent demo seeds.

### Uncommitted Changes in Current Local Working Tree (As of Writing)
If you are picking up from the local workspace (not just cloning `origin` `HEAD`), be aware of these **uncommitted local enhancements**:
1. **InfraMap Enhancement & Simplification (Tested & Verified locally, awaiting commit approval):**
   - `apps/web/src/components/inframap/inframap-intelligence-panels.tsx` *(new)* — Collapsible Spatial Intelligence sidebar panels (`Infrastructure Overview`, `Project Distribution`, `Active Conflicts`, `Risk Zones`, `Agency-wise Infrastructure`, `Asset Locations`) computed strictly from live authorized `/api/v1/inframap/*` feature collections.
   - `apps/web/src/components/inframap/inframap-workspace.tsx` *(modified)* — Consolidated secondary toolbar controls into a `Tools` dropdown (`Sri Lanka view`, `Data health`, `Map brief`, `Saved views`, `Copy link`, `Keyboard shortcuts`), defaulted desktop `sidebarOpen` to `true`, kept desktop sidebar open on search selection, and integrated `InframapIntelligencePanels`. **Strictly preserved** `inframap-map.tsx` and `map-style.ts` (MapLibre config, camera, basemap styles untouched).
   - `apps/web/src/lib/inframap/use-viewport-data.ts` *(modified)* — Added a 500 ms Sri Lanka fallback bounding box (`[79.4, 5.8, 82.0, 9.9]`, zoom `7.5`) when MapLibre has not yet emitted an initial `moveend`, preventing empty `0 features · 0 layers` states.
   - `apps/web/src/styles/mission-control-inframap.css` *(modified)* — Styles for `.im-tools-wrap`, `.im-tools-menu`, and `.im-intel-*` cards/bars.
2. **Presentation & Prompt Artifacts:** Modified/untracked files under `docs/Template and doc/` and `Prompts/`.

---

## 3. Monorepo & Technical Architecture

```text
InfraOS/
├── apps/
│   ├── web/                  # Next.js 16.4.6 App Router UI (TypeScript 5, React 19, Tailwind v4)
│   ├── api/                  # Express 5.2.1 REST + Socket.IO API (TypeScript 5.9, Mongoose 8.24)
│   └── ai-service/           # Python 3.12+ FastAPI stateless extraction, chunking, embeddings & Qdrant service
├── packages/
│   └── shared-types/         # Shared RBAC catalog, roles, scopes, domain DTOs, API contracts & GeoJSON types
├── docs/                     # ADRs, architecture specs, V2 design/engineering audits, release & demo guides
├── scripts/                  # Deployment smoke scripts (`smoke-deployed.mjs`)
├── Prompts/                  # Phase/feature prompt history
├── .github/workflows/ci.yml  # GitHub Actions CI (Web type-check/lint/test/build + API type-check/lint/build/test)
├── package.json              # npm workspaces root scripts
└── render.yaml               # 3-service Render production blueprint (api, web, ai)
```

### Technology Stack Breakdown

| Layer | Technologies & Versions | Notes |
|---|---|---|
| **Runtime** | Node.js `>= 22.0.0` (verified on `v24.10.0`), npm `>= 10` | npm workspaces only (never add Yarn/pnpm lockfiles) |
| **Frontend (`apps/web`)** | Next.js `16.4.6` (`--webpack`), React `19.2.8`, Tailwind CSS `4`, TanStack Query `5.104`, TanStack Table `8.21`, React Hook Form `7.89` + Zod `4.6`, MapLibre GL `6.16`, Recharts `3.11.3`, Socket.IO Client `4.8.4`, Radix UI / shadcn, Lucide React | Uses `--webpack` instead of Turbopack because shared TypeScript workspaces import with `.js` ESM extensions. Zero Next.js API routes (`app/api/*` forbidden). |
| **Backend (`apps/api`)** | Express `5.2.1`, Mongoose `8.24.4`, `jose` `6.2.13`, `bcryptjs` `3.0.3` (cost 12), `helmet` `8.3`, `express-rate-limit` `8.7`, `pino` `10.3`, `nodemailer` `10.4`, `socket.io` `4.8.4`, `zod` `4.6.5` | Modular monolith organized into **19 domain modules** with **57 Mongoose model files** and `2dsphere` geospatial indexes. |
| **AI Service (`apps/ai-service`)** | Python `3.12+`, FastAPI `>=0.115`, Uvicorn, Pydantic v2, `pypdf`, `python-docx`, `qdrant-client`, `httpx`, OpenRouter LLM/embedding compatible clients | Stateless compute service isolated behind HMAC/shared-secret signed internal HTTP requests (`AI_INTERNAL_SECRET`). Runs 97 `pytest` tests locally with fake/mock embeddings. |
| **Database & Vectors** | MongoDB `8.0` (Atlas in prod, local mongod or `MongoMemoryReplSet` in dev/test), Qdrant Cloud / self-hosted | Multi-document ACID transactions used in Finance/approvals (`startSession` / `inTransaction`). |
| **Deployment** | `render.yaml` (`infraos-api`, `infraos-web`, `infraos-ai`) | `infraos-web` uses Render `starter` plan due to Next.js build memory (>512 MB). |

---

## 4. Roles, Permissions & Security Architecture

### 7 System Roles (`packages/shared-types/src/identity.ts`)
Display names may vary in UI, while locked role keys (`SYSTEM_ROLE_KEYS`) never change:

| Role Key | Scope / Responsibility | Primary Workspace Route |
|---|---|---|
| `SUPER_ADMIN` | Platform governance, role/permission management, agency administration, registration approvals, system & AI management, full audit oversight | `/dashboard/super-admin` |
| `GOV_ADMIN` | Central government & financial oversight (budgets, payment approvals, coordination oversight, registrations) | `/dashboard/gov-admin` |
| `AGENCY_OFFICER` | Agency-scoped operations: project lifecycle management, RoadSync work requests, conflict coordination & resolution, citizen issue assignment | `/dashboard/agency` |
| `PROJECT_MANAGER` | Project delivery, milestones, Gantt dependencies, progress submissions, financial requests, risk review | `/dashboard/project-manager` |
| `CONTRACTOR` | External contractor staff linked to contractor organizations (`contractor-management`, assigned projects/milestones/inspections + narrowly scoped `contractor.payment.read`) | `/dashboard/contractor` |
| `INSPECTOR` | Independent field verification, inspection checklists, GPS-tagged evidence uploads, milestone sign-offs | `/dashboard/inspector` |
| `CITIZEN` | Public infrastructure explorer, pothole/water/power/drainage issue reporting, complaint tracking | `/portal`, `/portal/report`, `/portal/track` |

> **Scope Types (`SCOPE_TYPES`):** `PLATFORM`, `ORGANIZATION`, `AGENCY`, `ASSIGNED_PROJECT`, `ASSIGNED_INSPECTION`, `OWN_RECORD`, `PUBLIC`.

### Permission Model (`packages/shared-types/src/permissions.ts`)
Over 90 granular `resource.action` permissions enforced via `requireAuthenticated` + `requirePermission(...)` / `requireAnyPermission(...)`, covering:
- `profile.*`, `user.*`, `agency.*`, `role.*`, `permission.*`, `system.*`, `audit.*`
- `project.*`, `milestone.*`, `progress.*`
- `roadsync.work_request.*`, `roadsync.conflict.*`, `roadsync.coordination.*`
- `map.view.public`, `map.view.internal`, `map.layer.restricted`
- `risk.request`, `risk.read`, `risk.resolve`
- `document.*` (`upload`, `read`, `download`, `delete`, `process`, `ask`, `update`, `restrict`), `ai.manage`, `copilot.use`
- `contractor.*` (`read`, `manage`, `performance.read`, `payment.read`)
- `finance.budget.*`, `finance.payment.*`, `finance.expense.*`, `finance.report.export`
- `inspection.*` (`assign`, `read`, `submit`, `verify`, `reject`)
- `asset.*`, `maintenance.*`, `asset.conversion.approve`
- `citizen_issue.*`, `notification.*`

### Authentication & Hardening Highlights
- **Short-lived Access JWT** (15m default via `jose`) held **in memory** on the client (never `localStorage`), paired with **rotating HTTP-only refresh cookies** (`RefreshSession` / `TokenFamily` models with replay-attack family revocation).
- **Segregation of Duties (SoD):** Finance maker-checker (creator of a payment or budget revision cannot be the approver), dual-control asset handover approvals, inspector vs submitter separation, and admin-approved staff registrations (new registrations stay `PENDING` until reviewed by Super Admin/Gov Admin).
- **HTTP Hardening:** `helmet` (`crossOriginResourcePolicy: "cross-origin"`), strict CORS origin validator (`FRONTEND_ORIGIN`), `1mb` JSON limit, `express-rate-limit` (plus stricter per-user rate limiters on AI Q&A and diagnostics), structured `pino` logs + request IDs (`X-Request-Id`), and `no-store` cache headers on sensitive endpoints.

---

## 5. Complete Module & Route Inventory

### Backend API Modules (`apps/api/src/modules/` — mounted under `/api/v1`)
19 modules exposing ~380+ route handlers across `/api/v1`:
1. **`health`**: `/health`, `/ready` liveness & DB readiness checks.
2. **`identity`**: `/auth/*` (login, refresh, logout, email verification, password reset, registration), `/profile/*`, `/admin/users/*`, `/admin/registrations/*`, `/admin/roles/*`, `/admin/permissions/*`.
3. **`agencies`**: `/admin/agencies/*` (MINISTRY, DEPARTMENT, ROAD, WATER, ELECTRICITY, TELECOM, LOCAL_AUTHORITY, DRAINAGE, OTHER) + `/insights/coordination`.
4. **`audit`**: `/admin/audit-logs/*` (immutable queryable + exportable audit trail).
5. **`projects` (ProjectTrace)**: `/projects/*` — Full lifecycle transitions (`DRAFT` -> `SUBMITTED` -> `UNDER_REVIEW` -> `APPROVED` -> `ACTIVE` -> `ON_HOLD`/`DELAYED` -> `COMPLETED`/`CANCELLED`), milestones, dependency chains, progress logs, reviews, public portal publishing.
6. **`roadsync` (Conflict Engine)**: `/roadsync/*` — Work requests with GeoJSON polygons/lines/points, 2D spatial + date-window clash detection (`conflicts`), severity bands (`LOW`/`MEDIUM`/`HIGH`/`CRITICAL`) & scoring, cross-agency `coordination` threads, formal conflict `resolution`, approvals, scenario lab/advisor views, and history.
7. **`inframap`**: `/inframap/*` — Multi-layer GeoJSON tile/viewport endpoints (`projects`, `roadworks`, `conflicts`, `assets`, `utilities`, `risks`), dual permission filtering per layer, `ETag` conditional caching, feature detail inspection, spatial nearby probes, hazard exposure lookup, conflict evidence overlays, faceted search, and data health metrics.
8. **`contractors`**: `/contractors/*` and `/projects/:projectId/contractors/*` — Accredited contractor directory, capacity grades, active assignments, contractor user linkage, organization membership, and delivery/payment workspace.
9. **`finance`**: `/finance/*` — LKR ledger in minor units (`cents/paisa`), project budget baselines & revisions, maker-checker payments, project expenses, verified spend reconciliation, and CSV exports.
10. **`inspections`**: `/inspections/*`, `/projects/:projectId/inspections`, `/projects/:projectId/verified-progress` — Site inspection scheduling, checklist items, defect reports, GridFS photographic evidence storage, verification sign-off, and official verified progress calculation.
11. **`assets`**: `/assets/*`, `/assets/:assetId/maintenance`, `/maintenance/*` — Project-to-Asset conversion workflow (`asset.conversion.approve`), statutory Asset Passports, condition assessments, computed health scores, and recurring maintenance scheduling.
12. **`documents` (DocTrace)**: `/documents/*`, `/projects/:projectId/documents` — Validated file uploads (PDF, DOCX, TXT, PNG/JPEG with magic-byte + ZIP-bomb checks), immutable `DocumentVersion` records, confidential/sensitive markings, retention/expiry tracking, archive-first deletion, and links to projects/contractors/payments/inspections/assets.
13. **`ai` (RAG + Document Processing + Governance + Copilot)**:
    - `/documents/:id/ai/*` & `/ai/processing/*`: Async PDF/DOCX extraction -> semantic chunking -> embedding -> Qdrant upsert -> job tracking & bulk reindex.
    - `/ai/qa/*`, Summaries, Metadata Extraction: Citation-backed RAG answers constrained strictly to non-restricted, active authorized document versions in user's permitted agency/project scope; includes multi-turn thread history and user feedback.
    - `/ai/copilot/*`: Full-page & contextual drawer Copilot with planner/quick-facts/suggestions, 30-day thread retention, per-user concurrency guard (1 active turn), daily token/cost budget gates (`ai-gate.ts`), and `ai/status/lite` fail-closed health reporting.
    - `/admin` governance (`/ai/*` governance routes): Per-agency AI kill switches, quotas, budget controls, and quality analytics.
14. **`risk`**: `/risk/*`, `/projects/:projectId/risk` — Deterministic, versioned rule-based project risk assessment engine (`risk/engine/index.ts`), risk methodology transparency, risk scatter/trend analytics, scheduled bulk runs, resolution tracking, CSV export, and optional AI risk narrative generation.
15. **`issues` & `public`**: `/public/*`, `/issues/*` — Public project directory, public GeoJSON map, anonymous/citizen issue submission (`citizen_issue.create`) with tracking code lookup, internal triage, agency assignment, and resolution updates.
16. **`notifications` & `alerts`**: `/notifications/*`, `/alerts/*` — User-owned notifications + Socket.IO realtime delivery channel + operational alert feeds.
17. **`search`**: `/search/*` — Global cross-entity search (Ctrl+K).
18. **`reports`**: `/reports/*` — Executive & operational summary reporting and exports.

### Frontend Route Architecture (`apps/web/src/app/`)
130+ App Router pages (`page.tsx`), cleanly split into:
- **Protected Public & Auth Pages (English `/`, Sinhala `/si/*`, Tamil `/ta/*`):** `/`, `/about`, `/how-it-works`, `/faq`, `/contact`, `/accessibility`, `/privacy`, `/login`, `/signup`, `/register`, `/forgot-password`, `/reset-password`, `/portal`, `/portal/public`, `/portal/map`, `/portal/projects/[slug]`, `/portal/report`, `/portal/track`.
- **Authenticated Role Dashboards:** `/dashboard` (auto-routes), `/dashboard/super-admin`, `/dashboard/gov-admin`, `/dashboard/agency`, `/dashboard/project-manager`, `/dashboard/inspector`, `/dashboard/contractor`.
- **Core Workspaces:**
  - Projects: `/projects`, `/projects/new`, `/projects/reviews`, `/projects/[id]/overview`, `milestones`, `timeline`, `progress`, `finance`, `inspections`, `risk`, `activity`, `edit`, `review`.
  - RoadSync: `/roadsync`, `/roadsync/work-requests`, `/roadsync/work-requests/new`, `/roadsync/work-requests/[id]`, `/roadsync/conflicts`, `/roadsync/conflicts/[id]`, `advisor`, `lab`, `coordination/new`, `/roadsync/coordination`, `/roadsync/coordination/[id]`, `/roadsync/approvals`, `/roadsync/history`, `/roadsync/dashboard/brief`.
  - InfraMap: `/inframap` (plus **new** `InframapIntelligencePanels` sidebar sections + simplified `Tools` toolbar + SRI LANKA fallback bbox in `use-viewport-data.ts`).
  - Field & Lifecycle: `/inspections`, `/inspections/my`, `/inspections/[id]`, `/inspections/[id]/report`, `/assets`, `/assets/[id]`, `/assets/convert`, `/assets/conversions`, `/maintenance`, `/issues`, `/issues/[id]`, `/alerts`.
  - Contractors & Finance: `/contractors`, `/contractors/new`, `/contractors/[id]`, `/contractors/[id]/edit`, `/finance`, `/finance/payments`, `/finance/expenses`.
  - Documents, Risk & AI: `/documents`, `/documents/upload`, `/documents/[id]`, `/documents/processing`, `/documents/ai`, `/copilot`, `/risk`, `/risk/methodology`, `/ai/about`, `/reports`, `/insights/coordination`, `/search`, `/notifications`.
  - Governance & Admin: `/admin/users`, `/admin/registrations`, `/admin/agencies`, `/admin/roles`, `/admin/governance`, `/admin/audit-logs`, `/admin/security-alerts`, `/admin/system`, `/settings`, `/settings/ai`, `/settings/profile`, `/profile`.

---

## 6. UI/UX Design System & Trilingual Localization

- **Design Language:** **Civic Atlas Signature Light Edition** (light-only policy enforced in commit `85921ab`).
  - **Tokens:** Canvas `#F6F7F9`, Surface `#FFFFFF`, Sidebar `#FAFBFD`, Graphite Ink `#14202D`, Brand Accent `#FF5B00`, Accessible Orange `#B63D00` (WCAG contrast tested — `55/55` tests in `contrast.test.ts`), Borders `#E2E8F0`.
  - **Typography:** `Public Sans` (UI), `Geist Mono` (coordinates, financial numbers, codes, timestamps), `Noto Sans Sinhala`, `Noto Sans Tamil`.
  - **Shared Primitives:** `StaffWorkspaceShell`, `PortalShell`, `CommandHeader`, `KpiCard`, `StatusBadge`, `FilterBar`, `DataTable`, `ChartCard` (lazy Recharts), `LoadingState`, `EmptyState`, `ErrorState`, `DataSourceBadge`.
- **Trilingual (`EN` | `SI` | `TA`):**
  - Topbar locale switcher (`EN`, `සිංහල`, `தமிழ்`) backed by `useWorkspaceLocale`, plus full `/si/*` and `/ta/*` public routes and per-module dictionary files (`messages.ts`).
  - Public landing, login, signup, and locale routes are considered **protected pages** — do not alter their core structure unless explicitly tasked.

---

## 7. Synthetic Sri Lanka Demo Data & Document Corpus

Managed under `apps/api/src/database/seeds/`:
- **Strict Safety Guard (`helpers/seed-guard.ts`):** Refuses execution if `NODE_ENV === "production"` or if `MONGODB_DB_NAME` looks like production/Atlas (`infraos_prod`, etc.). Only runs on approved local/test DB names (`infraos_demo`, `infraos_test`, etc.).
- **Idempotency & Reset:** `seedDemoData()` is safe to run multiple times without creating duplicate records; `resetDemoData()` removes all synthetic demo collections cleanly.
- **Sector Coverage (`seed-sectors.ts`, `seed-showcase.ts`, `seed-projects.ts`):**
  - 10 multi-sector national/provincial projects across Sri Lanka (`INF-SEC_TRANS-001` Colombo-Kandy BRT, `INF-SEC_WATER-001`, `INF-SEC_RENEW-001`, `INF-SEC_TELECOM-001`, `INF-SEC_HEALTH-001`, `INF-SEC_EDU-001`, `INF-SEC_IRRIG-001`, `INF-SEC_HOUSE-001`, `INF-SEC_WASTE-001`, `INF-SEC_BRIDGE-001`), plus showcase (`INF-SHOW-001`..`006`), baseline road/bridge/water projects, and dedicated Risk demo projects (`seed-risk-demo.ts`).
  - Interconnected milestones, contractor assignments, LKR budgets/payments/expenses, inspections with PNG evidence, converted statutory assets, condition assessments, maintenance schedules, RoadSync overlapping work requests + detected conflicts + coordination threads, hazard zones, and citizen complaints.
- **Document Corpus (`seed-documents.ts` & `helpers/office-files.ts`):**
  - `DEMO_DOCUMENT_COUNT = 43` documents (`DOC-2026-900001` through `DOC-2026-900043`) across valid generated PDFs, multi-section `.docx` Word files, PNG engineering cross-sections, TXT circulars, multi-version files (`v1`..`v3`), sensitive/AI-restricted contracts, expiring approvals, trilingual notices (`EN`/`SI`/`TA`), and prompt-injection security test documents.
- **Demo Accounts (`seed-users.ts`, `seed-contractor-accounts.ts`):**
  - Seeded fixture accounts intentionally store `NON_LOGIN_PASSWORD_HASH` and `PENDING` status so no static passwords are exposed in Git. To log in locally during demos, run `npm run db:set-password` on your local database.

---

## 8. Pre-Existing Baseline vs. Planned Future Roadmap (Important Attribution Boundary)

The repository maintains a strict separation between **implemented V2 baseline functionality** and **planned future/buildathon concepts**:

| Category | Implemented in Current Repo | NOT Implemented Yet (Planned Future / Buildathon) |
|---|---|---|
| **Spatial & Operations** | ProjectTrace, RoadSync clash detection & coordination, InfraMap 6-layer MapLibre GIS + Spatial Intelligence panels, Inspections + evidence, Finance maker-checker, Assets & maintenance, Contractor workspace, Citizen portal | Automated AI Schedule / Route Optimizer |
| **Documents & AI** | DocTrace versioning, FastAPI PDF/DOCX extraction + Qdrant indexing, Document Q&A with strict RBAC/citations, Contextual Copilot (`copilot-turn.service.ts`) with gate & budget enforcement, Rule-based deterministic Risk Engine | Agentic multi-step RAG orchestration, Multi-agent NEXUS Mission Control autonomy, Trained ML predictive risk models |

*(Note: AI features require running `apps/ai-service` + configuring `OPENROUTER_API_KEY` + `QDRANT_URL`/`QDRANT_API_KEY`; without external credentials, the UI degrades cleanly to `AI unavailable`.)*

---

## 9. Environment Variables & Local Development Workflow

### Required Local Env Files (Never Commit Real Secrets)
- **`apps/api/.env`:**
  - `NODE_ENV=development`
  - `PORT=4000`
  - `FRONTEND_ORIGIN=http://localhost:3000`
  - `MONGODB_URI=mongodb://127.0.0.1:27017/infraos_demo` (must support transactions / replica set for finance writes)
  - `MONGODB_DB_NAME=infraos_demo`
  - `ACCESS_TOKEN_SECRET` & `REFRESH_TOKEN_SECRET` (local 32+ char secrets)
  - Optional AI/Storage/SMTP: `AI_BASE_URL`, `AI_INTERNAL_SECRET`, `STORAGE_PROVIDER` (`local` | `gridfs` | `r2`), `SMTP_*`
- **`apps/web/.env.local`:**
  - `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000` *(origin only — do NOT include `/api/v1`!)*
  - `NEXT_PUBLIC_AUTH_LOGIN_ENABLED=1`

### Essential Commands (PowerShell / Windows)
```powershell
# Install workspace packages
npm ci

# Seed local isolated demo database (NEVER run against Atlas prod)
npm run db:seed:core
npm run db:seed:demo
npm run db:seed:verify

# Run servers
npm run dev:api    # Express API on http://localhost:4000
npm run dev:web    # Next.js (--webpack) on http://localhost:3000
# Optional FastAPI AI Service on :8000:
apps\ai-service\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps/ai-service --port 8000

# Quality & Test Suites (run sequentially on Windows to protect RAM/CPU)
npm run type-check
npm run lint
npm run test:web
npm run test:api   # Uses isolated mongodb-memory-server automatically
npm run build
```

---

## 10. Latest Verified Test & Audit Snapshot

| Check | Result | Notes |
|---|---|---|
| **Web Type-Check & Lint** | **PASS** (`0` errors, `7` pre-existing warnings) | Verified after latest InfraMap enhancements |
| **Web Unit Tests (`npm run test:web`)** | **PASS** (`103` test files, `685` tests passed) | Vitest; includes RBAC matrix, WCAG contrast, charts, InfraMap pure logic |
| **Web Production Build (`npm run build:web`)** | **PASS** (`108/108` static pages + dynamic App Router routes compiled) | Verified with `next build --webpack` |
| **API Integration Tests** | **PASS** (`124` files passed, `1` skipped: `tests/ai-live.test.ts`; `1059` tests passed, `8` skipped in baseline freeze; `tests/seed.demo.test.ts` passed `5/5` after `c10cf55` seed expansion) | Uses `MongoMemoryReplSet`; live LLM test skips without API key |
| **AI Service (`pytest apps/ai-service`)** | **PASS** (`97/97` tests) | Documented in baseline freeze report (`v2.0.0-buildathon-baseline`) |
| **Authenticated Browser (Chrome CDP)** | **PASS** (`35/35` checks across 6 roles in baseline; `/inframap` verified with `0` console errors and `0` horizontal overflow at `1440px`, `768px`, `390px`) | Verified against isolated `MongoMemoryReplSet` |
| **Known Dependency Security Note** | `0` critical, `3` high (`npm audit --omit=dev --json` at freeze) | Caused by transitive `ws@8.21.3` under `socket.io-client -> engine.io-client@6.6.8` in `@infraos/web`; `@infraos/api` uses patched `ws@8.23.1`. |

---

## 11. Operating Rules for Any Collaborating AI Agent

1. **Follow `CLAUDE.md`:** Inspect only relevant slices, make the smallest correct edit, run focused tests first, and run heavy builds/suites **one at a time** (sequentially).
2. **Never use Next.js Route Handlers (`apps/web/src/app/api/*`)** — all backend logic belongs in `apps/api`.
3. **Never touch MapLibre basemap/camera configs (`inframap-map.tsx`, `map-style.ts`)** without an explicit GIS task.
4. **Never touch protected public/auth pages** (`/`, `/login`, `/signup`, `/register`, `/forgot-password`, `/reset-password`, `/si/*`, `/ta/*`) unless requested.
5. **Never run destructive Git commands (`git add .`, `git reset --hard`, `git clean -fd`, `force-push`)** or mutate MongoDB Atlas databases. Ask the owner before committing, tagging, pushing, or deploying.
6. **Always reuse `@infraos/shared-types`** and existing UI primitives/tokens (`globals.css`, `StaffWorkspaceShell`, `StatusBadge`, `ChartCard`) instead of creating parallel abstractions.
