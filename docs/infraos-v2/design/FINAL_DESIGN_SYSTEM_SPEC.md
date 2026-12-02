# INFRAOS V2 — Final Design System Specification (Civic Atlas Enterprise)

**Date:** 2026-12-03  
**Status:** Production-Verified (`apps/web/src/app/globals.css`, `apps/web/src/lib/design/contrast.test.ts` — 55/55 contrast tests passing)

## 1. Approved Color Tokens
- **Light Mode:** Canvas `#F6F7F9` (`--bg-canvas`), Surface `#FFFFFF` (`--bg-surface`), Quiet-Light Sidebar `#FAFBFD`, Graphite Ink `#14202D` (`--text-primary`), Brand Orange `#FF5B00`, Accessible Orange `#B63D00`, Border `#E2E8F0`.
- **Dark Mode (`[data-app-theme="dark"]` scoped strictly to authenticated `AppShell`):** Canvas `#0B1018`, Surface `#141C27`, Sidebar `#101822`, Dark Accent `#FF9A62`. Never bleeds onto protected public/auth pages.

## 2. Typography Stack
- **UI Sans:** Public Sans (`next/font/google`).
- **Tabular / Technical Mono:** Geist Mono (metrics, IDs, coordinates, audit timestamps).
- **Trilingual Support:** Noto Sans Sinhala (`si`), Noto Sans Tamil (`ta`).

## 3. Unified Shared Primitives
- `StaffWorkspaceShell` (responsive collapsible sidebar, topbar, command palette `Ctrl+K`, theme & locale switchers).
- `PortalShell` (citizen-facing public layout with academic/demo disclosure footer and `EN`/`සිං`/`த` switcher).
- `GovernanceStudioNav`, `TrustOperationsNav`, `IntelligenceInboxNav` (consistent module sub-navigation).
- `CommandHeader`, `MetricCard`, `KpiCard`, `StatusBadge`, `FilterBar`, `Pagination`, `Section`, `LoadingState`, `EmptyState`, `ErrorState`, `ChartCard` (lazy Recharts), `DataSourceBadge`.
