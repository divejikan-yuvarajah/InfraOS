# INFRAOS V2 — Phase 06 Feature Preservation, Security Review & Authenticated Browser Testing Blueprint

**Date:** 2026-12-03

## 1. Protected Pages & Completed Phases (Zero Modifications)
- Landing (`/`), Sign-in (`/login`), Sign-up (`/signup`), Public Registration (`/register`), Auth Recovery (`/forgot-password`, `/reset-password`), and all `/si/*` & `/ta/*` localized equivalents remain 100% untouched.
- Phase 02 `tokens.css` & `AppShell`, Phase 03 6 role dashboards, Phase 04/04B Spatial Operations (`ProjectTrace`, `RoadSync`, `InfraMap`), and Phase 05 7 Operational Intelligence modules (`Finance`, `Contractors`, `Inspections`, `Assets`, `DocTrace`, `Risk`, `Copilot`) remain preserved.

## 2. Phase 06 Critical Security Boundaries
1. **Privilege Escalation Prevention:** Role-assignment UI never allows granting roles above caller authority or removing the active-agency invariant.
2. **Audit Immutability & Redaction:** Audit logs have zero edit/delete actions; sensitive payloads/tokens remain redacted.
3. **Public vs. Private Citizen Boundary:** `/portal/*` never imports internal staff layers or private agency fields; `/portal/track` preserves anti-enumeration and strips internal staff notes; `/issues/[id]` visibly separates **Internal Notes** from **Citizen-Visible Updates**.
4. **Search Authorization:** `/search` returns strictly server-scoped authorized records.

## 3. Reusable Isolated Authenticated Browser Testing Protocol
- **Database:** Disposable `MongoMemoryReplSet` on `127.0.0.1` (`MONGODB_DB_NAME=infraos_test`, `NODE_ENV=test`) — strictly verified local host before connecting; never reads `apps/api/.env` or contacts MongoDB Atlas.
- **Seed:** `seedDemoData` + 7 active synthetic accounts across 6 roles & 2 agencies (`SUPER_ADMIN`, `GOV_ADMIN`, `AGENCY_OFFICER`, `PROJECT_MANAGER`, `CONTRACTOR`, `INSPECTOR`, `AGENCY_OFFICER #2`).
- **Dual-Server Execution:** Isolated Express API (`http://127.0.0.1:4054`) + Next.js web server (`http://localhost:3054` with `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4054`) + headless Chrome verification across login, protected routes, citizen portal, and admin workspaces, followed by immediate teardown of all temporary services.
