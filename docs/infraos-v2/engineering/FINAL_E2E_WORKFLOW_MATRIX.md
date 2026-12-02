# INFRAOS V2 — Final End-to-End Workflow Matrix

**Date:** 2026-12-03  
**Environments:** Isolated local `MongoMemoryReplSet` (`127.0.0.1`) + Express API (`4054`) + Next.js (`3054`) + Headless Chrome CDP + Backend/Frontend/AI automated test suites.

| # | Workflow Domain | Live Browser CDP Verification | Automated Integration / Unit Verification | Status |
|---|---|---|---|---|
| 1 | **Authentication & Sessions** | Login via `/login`, `httpOnly` refresh cookie, reload refresh (`200`), logout (`204`), 6 staff roles, `INSPECTOR -> 403`, `AGENCY_OFFICER -> 404`, production HTTP preview gate | `auth-session`, `auth-logout`, `auth-me`, `auth-agency-invariant`, `phase6-origin`, `auth.test.ts` | **PASS** |
| 2 | **Governance Studio** | Live render of `/admin/{agencies,users,roles,registrations,governance}` + `INSPECTOR` denial | `admin-users`, `admin-roles`, `agency-management`, `admin-registrations.routes`, `phase06-civic-governance` | **PASS** |
| 3 | **ProjectTrace** | Live `/dashboard`, `/projects`, cross-agency `404` denial | `projects-{foundation,dashboard,lifecycle,milestones,progress,review,timeline,activity,dependencies}` | **PASS** |
| 4 | **RoadSync** | Live `/roadsync` & Phase 04/04B captures | `roadsync-{assessment,conflict-records,coordination,dashboard,detection,geo,isolation,resolution,simulator,advisor,work-requests}` | **PASS** |
| 5 | **InfraMap** | Live `/inframap` & `/portal/map` | `inframap`, `inframap-advanced`, `inframap-context`, `inframap*.test.ts` | **PASS** |
| 6 | **Finance** | Live `/finance` checkpoint | `finance-{api,data,permissions,rules}`, `finance.test.ts` | **PASS** |
| 7 | **Contractors** | Live `/contractors` checkpoint | `contractors-{access,api,assignments,data,performance,rules}`, `contractors.test.ts` | **PASS** |
| 8 | **Inspections** | Live `/inspections` & `INSPECTOR -> /inspections/my` | `inspections-api`, `inspection-{permissions,rules,contractor-rules,backfill}`, `inspections.test.ts` | **PASS** |
| 9 | **Assets & Maintenance** | Live `/assets` checkpoint | `assets-api`, `asset-{permissions,rules,inspection}`, `maintenance-api`, `assets/view.test.ts` | **PASS** |
| 10 | **DocTrace** | Route & build verification | `documents-{api,access,model,upload,validation}`, `document-permissions`, `documents.test.ts` | **PASS** |
| 11 | **Risk Intelligence** | Live `/risk` checkpoint | `risk-{demo,engine,models,narrative,permissions,scheduler,service,sources}`, `risk/*.test.ts` | **PASS** |
| 12 | **AI Copilot** | Live `/copilot` checkpoint (AI unavailable fail-closed state verified) | `copilot`, `copilot-permissions`, `copilot-redteam`, `ai-safety-boundaries`, `apps/ai-service` `97/97` pytest (mocked/synthetic; live external LLM not called) | **PASS (Isolated/Mocked)** |
| 13 | **Notifications, Search & Reports** | Live `/notifications`, `/alerts`, `/search`, `/reports` captures | `projects-notifications`, `coordination-insights`, `reports/status-chart-data`, `phase06-civic-governance` | **PASS** |
| 14 | **Profile & Settings** | Live `/profile` capture | `profile-self-service`, `workspace-preferences`, `workspace-locale`, `theme-switch` | **PASS** |
| 15 | **Civic Connect** | Full live Chrome submit (`ISS-2026-000001`) -> Check-Your-Answers -> invalid track rejection -> valid track live render -> `/issues` desk -> mobile `390`/`320` -> `si`/`ta` | `public-cache`, `phase06-civic-governance` | **PASS** |
