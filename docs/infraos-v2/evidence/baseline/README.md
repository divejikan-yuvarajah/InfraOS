# INFRAOS V2 — Baseline Screenshot Evidence Log

> **Status:** **BLOCKED / PENDING BROWSER CONNECTION** (0 screenshots captured in Phase 01; none fabricated).  
> **Date:** 2026-12-02

## Blocker Summary
An isolated local Next.js server (`npm run start -w @infraos/web`, no production DB or credentials) booted cleanly on `http://localhost:3000` (ready in `788ms`), but Antigravity's `chrome_devtools` MCP server was not connected in this session. Per strict verification rules, no screenshots were fabricated and all visual baseline checks remain marked **UNVERIFIED**.

## How to Unblock & Capture Before Phase 02
1. Open Chrome and enable remote debugging at `chrome://inspect/#remote-debugging` (or approve Playwright headless capture in Task 04/05).
2. Start isolated local frontend: `npm run start -w @infraos/web` (for protected pages & `/dev/*` previews) or local dev API with disposable demo DB.
3. Save PNGs into this directory using the naming convention `<module>__<role-or-public>__<theme>__<locale>__<viewport>.png`:
   - **Protected Frozen:** `landing__public__light__en__1440.png`, `landing__public__light__si__1440.png`, `landing__public__light__ta__1440.png`, `landing__public__light__en__390.png`, `login__public__light__en__1440.png`, `register__public__light__en__1440.png`, `forgot-password__public__light__en__1440.png`.
   - **Dev Harnesses:** `dev-foundation__light__1440.png`, `dev-shell__light__1440.png`, `dev-shell__dark__1440.png`, `dev-charts__light__1440.png`, `dev-dashboard-pm__light__1440.png`, `dev-dashboard-pm__light__390.png`, `dev-dashboard-roles__light__1440.png`.
   - **Authenticated Role & Module Baselines (isolated local API):** 6 role dashboards, `/projects`, `/projects/[id]/overview`, `/roadsync`, `/inframap`, `/finance`, `/inspections`, `/documents`, `/admin/users`, `/settings`, `/portal`.
