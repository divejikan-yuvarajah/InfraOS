# INFRAOS V2 — Component & Stylesheet Inventory

> **Phase:** 01 (Task 01.2) | **Date:** 2026-12-02

## 1. Canonical Component Registry (Reuse as Single Source of Truth)
| Layer | Folder | Key Primitives | Status |
|---|---|---|---|
| **App Shell** | `components/shell/` (14 files) | `AppShell`, `Sidebar`, `SidebarNavGroup`, `Topbar`, `Breadcrumbs`, `AccountMenu`, `ThemeSwitch`, `LocaleSwitch`, `NotificationsBell`, `MobileNavDrawer`, `ConnectionStatus`, `PageContainer` | **Canonical** — refine to Concept A quiet-light rail in Task 08 |
| **Dashboards** | `components/dashboard/` (8 files) | `DashboardLayout`, `RoleDashboard`, `KpiRow`, `MainPanel`, `ActionQueue`, `ActivityFeed`, `DataFreshness`, `PerspectiveSwitcher` | **Canonical** — align to 8/4 decision layout in Tasks 09–11 |
| **Charts** | `components/charts/` (12 files) | `ChartCard`, `BarChart`, `LineAreaChart`, `DonutChart`, `Sparkline`, `ChartDataTable`, `ChartLegend`, `ChartTooltip`, `ChartState`, `lazy.tsx` | **Canonical** — keep lazy-loaded out of root bundle |
| **Tables** | `components/data-table/` (5) + `ui/table.tsx` | `DataTable`, `DataTableColumnHeader`, `DataTablePagination`, `Table*` | **Canonical** — already polished in Phase 5b (sticky header, skeleton, density, sort icons) |
| **Common & Feedback** | `components/common/` (10), `feedback/` (8), `ui/` (19), `forms/` (4) | `PageHeader`, `Section`, `KpiCard`, `StatusBadge`, `FilterBar`, `Pagination`, `EmptyState`, `ErrorState`, `ContentSkeleton`, `LoadingState`, Radix `ui/*` | **Canonical** — retire `civic-atlas-primitives.tsx` (855 lines) incrementally |

## 2. Monolith Components Flagged for Safe Decomposition (>500 Lines)
1. `portal/public-portal-client.tsx` (1,133 lines) — split in Task 28.
2. `profile/profile-page-client.tsx` (945 lines) — split into Account / Security / Preferences panels in Task 27.
3. `auth/global-command-palette.tsx` (944 lines) — restyle & extract search result renderers in Task 08.
4. `admin/admin-agencies-page-client.tsx` (940), `admin-users-page-client.tsx` (830), `admin-registrations-page-client.tsx` (800), `admin-roles-page-client.tsx` (510) — split in Task 24.
5. `common/civic-atlas-primitives.tsx` (855 lines) — migrate consumers to canonical `PageHeader`/`KpiCard`/`StatusBadge`, retire in Task 29.
6. `inframap/inframap-workspace.tsx` (724 lines) — split LayerRail / MapCanvas / FeatureInspector in Task 16.
7. `projects/project-milestones-client.tsx` (692), `project-dashboard.tsx` (652), `project-overview-client.tsx` (517) — split in Tasks 12–13.
8. `copilot/copilot-provider.tsx` (503 lines) — keep context lean in Task 23.
*(Note: `auth/register-wizard-form.tsx` [1,128] and `auth/auth-stitch-frame.tsx` [715] are **FROZEN**.)*

## 3. Stylesheet Inventory (36 Files, ~500 KB) & Retirement Plan
- **FROZEN Public/Auth CSS (10 files — DO NOT TOUCH):** `lp.css` (72 KB), `auth-access.css`, `auth-login.css`, `public-batch-2b-part1..3.css`, `public-connected-future.css`, `public-landing-layout.css`, `public-landing-motion.css`, `public-landing-visual-rescue.css`.
- **Canonical Foundation CSS (3 files — KEEP):** `tokens.css`, `layout-tokens.css`, `typography-tokens.css` (plus `app/globals.css`).
- **Legacy CSS Scheduled for Scoped Retirement (23 files, Tasks 05–29):**
  - Remove global imports of `mission-control.css` & `mission-control-dashboard.css` from `route-access-guard.tsx` (Task 05).
  - Retire `site-plan.css`, `site-plan-legacy.css`, `site-plan-projects.css` (Tasks 12–13).
  - Consolidate & retire 8 `mission-control-roadsync*.css` files (Tasks 14–15) and `mission-control-inframap.css` (Task 16).
  - Retire per-module legacy files (`finance.css`, `contractors.css`, `inspections.css`, `assets.css`, `doctrace*.css`, `ai-copilot.css`, `civic-atlas-command.css`) as each module migrates (Tasks 17–29).
