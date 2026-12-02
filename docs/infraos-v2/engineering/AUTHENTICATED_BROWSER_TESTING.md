# INFRAOS V2 — Authenticated Browser Testing Gate (Phase 06 Pre-Flight)

**Date:** 2026-12-03  
**Branch:** `feature/infraos-v2-phase06-civic-governance` (branched from `1d47e35`)  
**Gate Decision:** **PASS** — All 10 mandatory §4.2 authenticated browser checks verified in real headless Chrome via Chrome DevTools Protocol (CDP) against an isolated local `MongoMemoryReplSet`.

---

## 1. Isolated Test Environment Setup (Zero Production / Atlas Contact)

| Service | Host / Endpoint | Isolation Controls |
|---|---|---|
| **Database** | `127.0.0.1` (`MongoMemoryReplSet`, `infraos_test`, `NODE_ENV=test`) | Explicit URI assertion (`127.0.0.1` / `localhost` only); `apps/api/.env` never loaded or modified; zero MongoDB Atlas contact |
| **API Server** | `http://localhost:4054` (`apps/api/src/app.ts`) | Ephemeral synthetic `ACCESS_TOKEN_SECRET` / `REFRESH_TOKEN_SECRET`; `FRONTEND_ORIGIN=http://localhost:3054`; seeded via `seedDemoData` + 7 synthetic `@infraos.test` accounts across 6 staff roles & 2 agencies |
| **Web Frontend** | `http://localhost:3054` (`apps/web`, `INFRAOS_NEXT_DIST_DIR=.next-e2e`) | `NEXT_PUBLIC_API_BASE_URL=http://localhost:4054` overrides `.env.local`; verified `externalRequestsDetected: []` (zero requests to `onrender.com` or `mongodb.net`) |
| **Browser Engine** | `C:\Program Files\Google\Chrome\Application\chrome.exe` (`--headless=new --remote-debugging-port=...`) | Native Node v24.10.0 WebSocket CDP client (zero new npm dependencies); isolated temp `--user-data-dir` |

---

## 2. Mandatory §4.2 Verification Results

| # | Requirement | Status | Observed Evidence (No Secrets Logged) |
|---|---|---|---|
| 1 | **Session establishment via unchanged `/login`** | **PASS** | Typed synthetic credentials into `/login`, clicked submit -> `POST /api/v1/auth/login` (`200`), `GET /api/v1/auth/me` (`200`), redirected to `/dashboard` |
| 2 | **Cookie behavior (`httpOnly`, `Secure`, `SameSite=None`)** | **PASS** | `infraos_refresh` cookie (`Path=/api/v1/auth`, `HttpOnly`, `SameSite=None`) persisted across page navigation and reload on `localhost` secure context; not readable from `document.cookie` |
| 3 | **Session refresh on hard reload** | **PASS** | `Page.reload({ ignoreCache: true })` on `/dashboard` triggered `POST /api/v1/auth/refresh` (`200`) and preserved authenticated `/dashboard` render |
| 4 | **Logout flow** | **PASS** | Clicked `Sign out` button -> `POST /api/v1/auth/logout` (`204`), redirected to `/login`, session cleared |
| 5 | **All six authenticated staff dashboards** | **PASS** | Signed in via `/login` as `SUPER_ADMIN`, `GOV_ADMIN`, `AGENCY_OFFICER`, `PROJECT_MANAGER`, `CONTRACTOR` (`/dashboard`), and `INSPECTOR` (`/inspections/my`); genuine screenshots captured in `evidence/phase-06/authenticated-e2e/` |
| 6 | **Role-specific navigation** | **PASS** | `SUPER_ADMIN` & `GOV_ADMIN`: `hasAdminNav: true`; `AGENCY_OFFICER`, `PROJECT_MANAGER`, `CONTRACTOR`, `INSPECTOR`: `hasAdminNav: false` |
| 7 | **Unauthorized direct route access** | **PASS** | `INSPECTOR` navigating directly to `/admin/users` received `403` on `/api/v1/admin/users` & `/api/v1/admin/agencies`; UI rendered `"You do not have access to staff administration."` (`unauthorized__inspector_admin_users__1440.png`) |
| 8 | **Cross-agency resource denial** | **PASS** | `AGENCY_OFFICER` (Agency 0) navigating to Agency 1 project (`/projects/6b10793374cc70e182c0fe8f/overview`) received `404` anti-enumeration denial from `/api/v1/projects/:id`; zero cross-agency data rendered (`cross-agency-denial__agency_officer__1440.png`) |
| 9 | **Protected-page navigation** | **PASS** | `/` and `/login` rendered unmodified; baseline captures saved in `evidence/phase-06/protected-page-regression/` |
| 10 | **Actual authorized application rendering** | **PASS** | Verified live data (`Agencies: 8`, `Staff accounts: 11`, `Active projects: 9`, `LKR 2,363,100,000` provisional paid) rendered with zero runtime errors |

---

## 3. Phase 05 Acceptance Checkpoint (Live Authenticated Browser)

| Module | Route Checked | H1 / Status | Runtime Errors | Finding |
|---|---|---|---|---|
| **Finance** | `/finance` | `Finance dashboard` (8,306 chars) | None | **PASS** — renders cleanly with live seeded records |
| **Contractors** | `/contractors` | `Contractors` (2,325 chars) | None | **PASS** — directory & Partner Evidence Lens intact |
| **Inspections** | `/inspections` | `Inspections` (5,233 chars) | None | **PASS** — renders cleanly |
| **Assets & Maintenance** | `/assets` | `Assets` (3,173 chars) | None | **PASS** — renders cleanly |
| **DocTrace** | `/documents` | Confirmed route exists (`/doctrace` is 404; canonical route is `/documents`) | None | **PASS** |
| **Risk Intelligence** | `/risk` | `Explainable Risk Intelligence` (6,421 chars) | None | **PASS** — renders cleanly |
| **AI Copilot** | `/copilot` | `Infrastructure Copilot` (2,341 chars) | None | **PASS** — renders cleanly inside `StaffWorkspaceShell` |

---

## 4. Genuine Defects Discovered in Pre-Implementation `before/` Screenshots

Inspecting actual authenticated `before/` screenshots revealed concrete visual and honesty defects that Phase 06 Stage B will directly fix:
1. **Task 24 (`/admin/agencies`, `/admin/users`):** Dark navy header cards (`bg-slate-900` / dark slate) render **dark text on dark backgrounds** (illegible titles and avatar initials); selected badge on `/admin/agencies` has near-invisible white text on light gray; `/admin/users` clips the `Status` column on the right; both files contain hardcoded fabricated default gazette references (`GAZ-2026-EXT-2419/08`, `GAZ-2026-0891`).
2. **Task 25 (`/admin/system`):** Displays non-functional local toggles labeled `ENABLED (FIDO2)` and `STRICT (2-KEY)` under a `Policy Enforced` dark banner (dark text on dark background).
3. **Task 26 (`/notifications`, `/alerts`, `/search`):** `/notifications` displays a raw MongoDB ObjectId (`Scope: 6b10793374cc70e182c0fe46`); `/alerts` and `/search` use hardcoded light-only `bg-white text-slate-900` Tailwind classes with no dark mode support and no contextual reading pane or grouped search categories.
4. **Task 27 (`/profile`, `/settings`):** Uses `[PROVISIONAL V2]` / `[ACTIVE · GOV VERIFIED]` jargon instead of clear `Synced to Account` vs. `Saved on This Device` scope indicators.
5. **Task 28 (`/portal/report`, `/issues`):** `/portal/report` truncates step pills with redundant numbering (`01 1. Category ...`); `/issues` renders duplicate `Citizen Issues Inbox` headers.
