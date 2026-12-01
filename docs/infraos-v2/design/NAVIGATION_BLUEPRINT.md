# INFRAOS V2 — Navigation Blueprint

> **Phase:** 01 | **Date:** 2026-12-02 | **Security Rule:** Sidebar filtering is UX only; `route-access-guard.tsx` and API `requirePermission` remain the sole security boundary.

## 1. Primary Sidebar Structure (Permission-Filtered via `workspace-nav.ts`)
| Group | Item | Canonical Route | Visible Roles | Notes |
|---|---|---|---|---|
| **Core** | Overview | `/dashboard` | All authenticated | Routes to role-specific dashboard |
| **Core** | Projects | `/projects` | Staff (`project.read`) | Reviews & 11 sub-routes live in-page / contextual tabs |
| **Core** | RoadSync | `/roadsync` | Staff (`roadsync.*`) | Moves `work-requests`, `conflicts`, `coordination`, `approvals`, `history` into local RoadSync tabs; preserves all deep links |
| **Core** | InfraMap | `/inframap` | Staff GIS scope | Full-bleed map workspace |
| **Operations** | Inspections | `/inspections` | Staff (`inspection.*`) | Inspector defaults to `/inspections/my` tab |
| **Operations** | Finance | `/finance` | Office/Finance (`finance.*`) | Expenses & Payments as local sub-tabs |
| **Operations** | Contractors | `/contractors` | Staff (`contractor.read`) | Directory + assignments |
| **Operations** | Assets & Maint. | `/assets` | Staff (`asset.read`) | Conversions & `/maintenance` as local sub-tabs |
| **Operations** | Citizen Issues | `/issues` | Staff (`citizen_issue.read`) | Triage inbox |
| **Intelligence** | Documents | `/documents` | Staff (`document.read`) | Upload, Processing, AI Search as local sub-tabs |
| **Intelligence** | Risk | `/risk` | Staff (`risk.read`) | Methodology as local sub-tab |
| **Intelligence** | Reports | `/reports` | Staff (`report.view`) | Exports & coordination insights |
| **Governance** | Administration | `/admin/governance` | `SUPER_ADMIN`, `GOV_ADMIN` only | Agencies, Users, Roles, Registrations, Audit Logs, Security Alerts, System as local admin tabs |

## 2. Topbar & Global Controls (`56px` height)
- **Left:** Mobile nav button (`<1024px`) + `Breadcrumbs` (module -> record code).
- **Center:** Global Command Palette trigger (`Ctrl+K` / `Cmd+K`) — single unified search/jump bar (no duplicate search box).
- **Right:** Agency Scope pill, Contextual Copilot side-panel toggle, `LocaleSwitch` (`EN`/`SI`/`TA`), `NotificationsBell` (real unread count only), `AccountMenu` (with `ThemeSwitch` Light/Dark/System + Profile/Settings + Sign Out).
