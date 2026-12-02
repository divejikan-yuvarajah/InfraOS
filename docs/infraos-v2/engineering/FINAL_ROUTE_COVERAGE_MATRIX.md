# INFRAOS V2 — Final Route Coverage Matrix (129 Reconciled Routes)

**Date:** 2026-12-03  
**Reconciliation:** `129` actual `apps/web/src/app/**/page.tsx` routes discovered on disk (`108` compiled route entries reported by `next build` due to Next.js grouping/static asset reporting). Every route is explicitly classified below.

| Category | Route Pattern(s) | Count | Authorized Roles / Scope | Design System | Verification Status | Evidence |
|---|---|---:|---|---|---|---|
| **Protected Landing & Public Info (`en`, `si`, `ta`)** | `/`, `/about`, `/accessibility`, `/contact`, `/faq`, `/how-it-works`, `/privacy` (+ `/si/*`, `/ta/*`) | 21 | Public (Protected — untouched) | Preserved Baseline | **Verified** | `protected-page-regression/` + `landing-*.test.ts` |
| **Protected Auth & Onboarding (`en`, `si`, `ta`)** | `/login`, `/signup`, `/register`, `/forgot-password`, `/reset-password` (+ `/si/*`, `/ta/*`) | 15 | Public (Protected — untouched) | Preserved Baseline | **Verified** | Live Chrome login/logout/refresh + `auth.test.ts` |
| **Staff Role Dashboards** | `/dashboard`, `/dashboard/{super-admin,gov-admin,agency,project-manager,contractor,inspector}` | 7 | 6 Staff Roles (Scoped) | Civic Atlas Enterprise | **Verified** | Live Chrome screenshots across all 6 roles + `role-dashboard.test.ts` |
| **ProjectTrace** | `/projects`, `/projects/new`, `/projects/reviews`, `/projects/[id]`, `/projects/[id]/{overview,activity,edit,finance,inspections,milestones,progress,review,risk,timeline}` | 14 | Staff (Agency/Assignment Scoped) | Civic Atlas Enterprise | **Verified** | Cross-agency `404` browser check + `projects-*.test.ts` |
| **RoadSync** | `/roadsync`, `/roadsync/{approvals,conflicts,coordination,history,work-requests}`, `/roadsync/dashboard/brief`, `/roadsync/work-requests/{new,[id]}`, `/roadsync/coordination/[id]`, `/roadsync/conflicts/[id]{,/advisor,/coordination/new,/lab}` | 14 | Staff (Agency Scoped) | Civic Atlas Enterprise | **Verified** | Phase 04/04B live captures + `roadsync-*.test.ts` |
| **InfraMap** | `/inframap` | 1 | Staff (Agency Scoped) | Civic Atlas Enterprise | **Verified** | `inframap*.test.ts` + live build |
| **Finance** | `/finance`, `/finance/expenses`, `/finance/payments` | 3 | Staff (Role/Agency Scoped) | Civic Atlas Enterprise | **Verified** | Live Chrome checkpoint + `finance*.test.ts` |
| **Contractors** | `/contractors`, `/contractors/new`, `/contractors/[id]`, `/contractors/[id]/edit` | 4 | Staff (Scoped) | Civic Atlas Enterprise | **Verified** | Live Chrome checkpoint + `contractors*.test.ts` |
| **Inspections** | `/inspections`, `/inspections/my`, `/inspections/[id]`, `/inspections/[id]/report` | 4 | Staff / Inspector | Civic Atlas Enterprise | **Verified** | Live Chrome (`INSPECTOR` -> `/inspections/my`) + `inspections*.test.ts` |
| **Assets & Maintenance** | `/assets`, `/assets/[id]`, `/assets/conversions`, `/assets/convert`, `/maintenance` | 5 | Staff (Scoped) | Civic Atlas Enterprise | **Verified** | Live Chrome checkpoint + `assets*.test.ts` |
| **DocTrace** | `/documents`, `/documents/[id]`, `/documents/upload`, `/documents/processing`, `/documents/ai` | 5 | Staff (Scoped) | Civic Atlas Enterprise | **Verified** | `documents*.test.ts` + live build |
| **Risk Intelligence** | `/risk`, `/risk/methodology` | 2 | Staff (Scoped) | Civic Atlas Enterprise | **Verified** | Live Chrome checkpoint + `risk*.test.ts` |
| **AI Copilot & AI Info** | `/copilot`, `/ai/about`, `/settings/ai` | 3 | Staff (Scoped) | Civic Atlas Enterprise | **Verified** | Live Chrome checkpoint + `copilot*.test.ts` + `97/97` Python pytest |
| **Governance Studio (Task 24)** | `/admin/governance`, `/admin/agencies`, `/admin/users`, `/admin/roles`, `/admin/registrations` | 5 | `SUPER_ADMIN`, `GOV_ADMIN` | Civic Atlas Enterprise | **Verified** | Live Chrome light/dark + `INSPECTOR` `403` + `admin-*.test.ts` |
| **Trust & Operations (Task 25)** | `/admin/audit-logs`, `/admin/security-alerts`, `/admin/system` | 3 | `SUPER_ADMIN`, `GOV_ADMIN` | Civic Atlas Enterprise | **Verified** | Live Chrome light/dark + `phase06-civic-governance.test.ts` |
| **Intelligence Inbox (Task 26)** | `/notifications`, `/alerts`, `/search`, `/reports`, `/insights/coordination` | 5 | Authenticated Staff | Civic Atlas Enterprise | **Verified** | Live Chrome captures + `phase06-civic-governance.test.ts` |
| **Personal Workspace (Task 27)** | `/profile`, `/settings`, `/settings/profile` | 3 | Authenticated Self | Civic Atlas Enterprise | **Verified** | Live Chrome capture + `profile-self-service.test.ts` |
| **Civic Connect & Issues (Task 28)** | `/portal`, `/si/portal`, `/ta/portal`, `/portal/{public,map,report,track}`, `/portal/projects/[slug]`, `/issues`, `/issues/[id]` | 10 | Public (`/portal*`), Staff (`/issues*`) | Civic Atlas Enterprise | **Verified** | Live Chrome E2E (`ISS-2026-000001` submit + track) + mobile `390`/`320` + `en`/`si`/`ta` |
| **Dev-Only Previews** | `/dev/{charts,dashboard-pm,dashboard-roles,foundation,shell}` | 5 | Internal Dev Preview | Civic Atlas Enterprise | **Intentionally Excluded** from prod release flows | Compiled cleanly in build; non-production dev harnesses |
| **Total Reconciled** | **All `apps/web/src/app/**/page.tsx` files** | **129** | — | — | **124 Verified, 5 Dev-Only Excluded, 0 Unexplained Omissions** | — |
