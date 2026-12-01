# INFRAOS V2 — Complete Route Inventory (129 Routes)

> **Phase:** 01 (Task 01.3) | **Audited:** 2026-12-02 | **Source:** `apps/web/src/app/**/page.tsx`  
> Every existing Next.js route is classified as `preserve` (FROZEN), `redesign`, or `development-only`. Zero routes are removed or redirected without owner approval.

| Route Path | Module | Classification | Authorized Roles | Primary Purpose & Notes |
|---|---|---|---|---|
| `/`, `/si`, `/ta` | Landing | **preserve** | Public | Public landing pages (EN/SI/TA). Strictly frozen. |
| `/login`, `/si/login`, `/ta/login` | Auth | **preserve** | Public | Staff/citizen sign-in (EN/SI/TA). Strictly frozen. |
| `/register`, `/si/register`, `/ta/register` | Auth | **preserve** | Public | Account registration wizard (EN/SI/TA). Strictly frozen. |
| `/signup`, `/si/signup`, `/ta/signup` | Auth | **preserve** | Public | Sign-up entry (EN/SI/TA). Strictly frozen. |
| `/forgot-password`, `/si/forgot-password`, `/ta/forgot-password` | Auth Recovery | **preserve** | Public | Password recovery request. Frozen by default. |
| `/reset-password`, `/si/reset-password`, `/ta/reset-password` | Auth Recovery | **preserve** | Public | Password reset completion. Frozen by default. |
| `/about`, `/accessibility`, `/contact`, `/faq`, `/how-it-works`, `/privacy` (+ `/si/*`, `/ta/*` = 18 routes) | Public Info | **preserve** *(optional refine in Task 28 if owner approves)* | Public | Public informational & legal pages; must not touch shared landing CSS/components. |
| `/portal`, `/si/portal`, `/ta/portal`, `/portal/public`, `/portal/map`, `/portal/projects/[slug]`, `/portal/report`, `/portal/track` (8 routes) | Citizen Portal | **redesign** | Public / Citizen | Public project explorer, safe map, GOV.UK-style issue report & tracking. Public allowlist only. |
| `/dashboard` | Dashboard | **redesign** | All authenticated | Role-aware dashboard router / overview. |
| `/dashboard/super-admin` | Dashboard | **redesign** | `SUPER_ADMIN` | Platform safety, registrations, agencies, system health. |
| `/dashboard/gov-admin` | Dashboard | **redesign** | `GOV_ADMIN`, `SUPER_ADMIN` | National portfolio, critical clashes, spend, escalations. |
| `/dashboard/agency` | Dashboard | **redesign** | `AGENCY_OFFICER` (+ admins) | Agency coordination, permits, work requests, approvals. |
| `/dashboard/project-manager` | Dashboard | **redesign** | `PROJECT_MANAGER` (+ admins) | Delivery threats, overdue milestones, reviews, conflicts. |
| `/dashboard/contractor` | Dashboard | **redesign** | `CONTRACTOR` (+ admins) | Assigned projects, deliverables, evidence submissions. |
| `/dashboard/inspector` | Dashboard | **redesign** | `INSPECTOR` (+ admins) | Field inspection schedule, pending reports, mobile queue. |
| `/projects`, `/projects/new`, `/projects/reviews` | ProjectTrace | **redesign** | Staff (`project.read/create/approve`) | Portfolio table, project creation form, review queue. |
| `/projects/[id]`, `/projects/[id]/{overview,edit,milestones,timeline,progress,finance,inspections,risk,activity,review}` (11 routes) | ProjectTrace | **redesign** | Scoped staff (`project.*`) | Unified 11-tab project workspace; preserve lifecycle transitions & deep links. |
| `/roadsync`, `/roadsync/dashboard/brief` | RoadSync | **redesign** | Staff (`roadsync.conflict.read`) | Coordination overview, ranked conflicts, `PartialScanBanner`. |
| `/roadsync/work-requests`, `/roadsync/work-requests/new`, `/roadsync/work-requests/[id]` | RoadSync | **redesign** | Staff (`roadsync.work_request.*`) | Work request registry, GeoJSON permit form, detail view. |
| `/roadsync/conflicts`, `/roadsync/conflicts/[id]`, `/roadsync/conflicts/[id]/{advisor,lab,coordination/new}` (5 routes) | RoadSync | **redesign** | Staff (`roadsync.conflict.*`) | Conflict inbox, map/schedule comparison, advisor, simulation lab, new coordination. |
| `/roadsync/coordination`, `/roadsync/coordination/[id]`, `/roadsync/approvals`, `/roadsync/history` (4 routes) | RoadSync | **redesign** | Staff (`roadsync.coordination.*`) | Coordination cases, negotiation thread, approval gates, audit history. |
| `/inframap` | InfraMap GIS | **redesign** | Staff GIS read scope | Map-first ArcGIS Calcite-style workspace (280px layer rail, MapLibre, 360px inspector). |
| `/finance`, `/finance/expenses`, `/finance/payments` (3 routes) | Finance | **redesign** | Office/Finance (`finance.*`) | Budget summary, expense ledger, payment approval & maker-checker workflows. |
| `/contractors`, `/contractors/new`, `/contractors/[id]`, `/contractors/[id]/edit` (4 routes) | Contractors | **redesign** | Staff (`contractor.*`) | Contractor directory, onboarding, profile/assignments, edit form. |
| `/inspections`, `/inspections/my`, `/inspections/[id]`, `/inspections/[id]/report` (4 routes) | Inspections | **redesign** | Staff (`inspection.*`) | Inspection queue, inspector mobile worklist, detail, field report + GPS/camera. |
| `/assets`, `/assets/[id]`, `/assets/conversions`, `/assets/convert`, `/maintenance` (5 routes) | Assets & Maint. | **redesign** | Staff (`asset.*`, `maintenance.*`) | Asset register, passport, project-to-asset conversion, maintenance queue. |
| `/documents`, `/documents/[id]`, `/documents/upload`, `/documents/processing`, `/documents/ai` (5 routes) | DocTrace | **redesign** | Staff (`document.*`) | Searchable library, preview/versions, upload, processing jobs, RAG AI search. |
| `/copilot`, `/ai/about`, `/settings/ai` (3 routes) | AI & Governance | **redesign** | Staff (`ai.*`; `/ai/about` public-safe) | Full Copilot workspace, AI transparency page, AI governance/cost settings. |
| `/risk`, `/risk/methodology` (2 routes) | Risk Intelligence | **redesign** | Staff (`risk.*`) | Risk register, factor evidence, `SourceAvailabilityBanner`, methodology docs. |
| `/admin/{governance,agencies,users,roles,registrations,audit-logs,security-alerts,system}` (8 routes) | Administration | **redesign** | `SUPER_ADMIN`, `GOV_ADMIN` | Platform governance, agency hierarchy, users, RBAC roles, registrations, audit logs, alerts, health. |
| `/alerts`, `/notifications`, `/search`, `/reports`, `/insights/coordination`, `/issues`, `/issues/[id]` (7 routes) | Ops & Reporting | **redesign** | Authenticated / scoped staff | Operational alerts, notifications inbox, global search, CSV reports, coordination insights, staff issue triage. |
| `/profile`, `/settings`, `/settings/profile` (3 routes) | Profile & Settings | **redesign** | All authenticated | Account security, locale, theme, density, reduced motion. |
| `/dev/foundation`, `/dev/shell`, `/dev/charts`, `/dev/dashboard-pm`, `/dev/dashboard-roles` (5 routes) | Dev Harnesses | **development-only** | Dev only (`notFound()` in prod) | Isolated design-system, shell, chart, and dashboard preview harnesses. |

**Total:** `129` `page.tsx` routes (`36` preserve/frozen, `88` redesign, `5` development-only).
