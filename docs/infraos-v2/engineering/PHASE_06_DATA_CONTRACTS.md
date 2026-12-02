# INFRAOS V2 — Phase 06 Data Contracts & Route Coverage Matrix

**Date:** 2026-12-03

| Task | Workspace | Routes | Source Components | Security & Data Integrity Rules |
|---|---|---|---|---|
| **24** | **Governance Studio** | `/admin/agencies`, `/admin/users`, `/admin/roles`, `/admin/registrations`, `/admin/governance` | `admin-agencies-page-client.tsx`, `admin-users-page-client.tsx`, `admin-roles-page-client.tsx`, `admin-registrations-page-client.tsx`, `admin-governance-page-client.tsx` | Preserve role hierarchy, active-agency invariant, registration review audit trail; never expose password hashes or tokens |
| **25** | **Trust & Operations** | `/admin/audit-logs`, `/admin/security-alerts`, `/admin/system` | `admin-audit-logs-page-client.tsx`, `admin-security-alerts-page-client.tsx`, `admin-system-page-client.tsx` | Immutable audit records; strict secret redaction; genuine health probe states only (no fabricated uptime % or latency) |
| **26** | **Intelligence Inbox** | `/alerts`, `/notifications`, `/search`, `/reports`, `/insights/coordination` | `app/alerts`, `app/notifications`, `app/search`, `reports-client.tsx`, `app/insights/coordination` | Preserve real-time subscriptions, authorized search scoping, honest partial-coverage disclosures |
| **27** | **Personal Workspace** | `/profile`, `/settings`, `/settings/profile` | `profile-page-client.tsx`, `settings-page-client.tsx` | Preserve Phase 05 `/settings/ai`; clearly separate local device prefs from server-persisted profile data |
| **28** | **Civic Connect** | `/portal`, `/portal/public`, `/portal/map`, `/portal/projects/[slug]`, `/portal/report`, `/portal/track`, `/issues`, `/issues/[id]` | `portal-shell.tsx`, `public-portal-client.tsx`, `portal-directory-client.tsx`, `portal-map-client.tsx`, `portal-project-detail-client.tsx`, `portal-report-wizard.tsx`, `portal-track-client.tsx`, `issues-inbox-client.tsx`, `issue-detail-client.tsx` | Public-safe endpoints only on `/portal*`; anti-enumeration tracking; strict separation of internal staff notes vs. citizen-visible updates; clear academic/demo status disclosure |
