# INFRAOS V2 — Phase 02 Design System & Token Specification

> **Phase:** 02 (Task 05) | **Date:** 2026-12-02 | **Source of Truth:** `apps/web/src/styles/tokens.css`, `apps/web/src/lib/design/design-tokens.ts`

## 1. Quiet-Light Civic Atlas Enterprise Tokens (Scoped to `[data-app-shell]`)
| Token | Light Mode (`[data-app-shell]`) | Dark Mode (`[data-app-theme="dark"]`) | WCAG 2.2 AA Verification |
|---|---|---|---|
| Canvas (`--background`) | `#f6f7f9` | `#0b1018` | Verified in `contrast.test.ts` (55/55 PASS) |
| Surface (`--surface`) | `#ffffff` | `#141c27` | Verified |
| Muted Surface (`--surface-muted`) | `#f0f2f5` | `#1b2532` | Verified |
| Sidebar (`--shell-sidebar-bg`) | `#fafbfd` (Quiet Light) | `#101822` | Verified |
| Sidebar Border (`--shell-sidebar-border`) | `#e2e8f0` | `#2d3948` | `1px` crisp hairline |
| Sidebar Text (`--shell-sidebar-text`) | `#14202d` | `#f1f5f9` | >= 15:1 on sidebar bg |
| Sidebar Muted (`--shell-sidebar-text-muted`) | `#526071` | `#94a3b8` | >= 5.6:1 on sidebar/hover/active |
| Sidebar Active Bg (`--shell-sidebar-bg-active`) | `#fff4ed` | `#271b14` | Subtle orange tint |
| Sidebar Active Accent (`--shell-sidebar-accent`) | `#b63d00` | `#ff9a62` | >= 5.5:1 on active & sidebar |
| Status: Success / Warning / Danger / Info / Neutral / Disabled / Unavailable | All paired fg/bg/border tokens | All paired dark fg/bg/border tokens | >= 4.5:1 normal text |

## 2. Typography, Motion, Tables, Charts & Responsive Rules
- **Typography:** Public Sans (UI), Geist Mono (`tabular-nums` for KPIs/IDs/LKR), Noto Sans Sinhala & Tamil (`line-height: 1.7–1.75` for Indic, no forced uppercase).
- **Motion (`tokens.css` & `globals.css`):** `--motion-fast: 120ms`, `--motion-base: 160ms`, `--motion-slow: 200ms`, `--motion-ease: cubic-bezier(0.2, 0, 0, 1)`; suppressed under `@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`.
- **Tables & Filters:** Sticky headers, sort indicators (`ArrowUp`/`ArrowDown`/`ArrowUpDown`), skeleton rows, `useWorkspaceDensity()` comfortable/compact rows, horizontal `.table-scroll-hint`, semantic `FilterBar` with removable active chips and reset control (`cac-inset` removed).
- **Charts (`components/charts/`):** Recharts wrappers lazy-loaded out of root bundle; 6 dark/light categorical series >= 3:1 contrast (`chart-theme.test.ts` 18/18 PASS); accessible `ChartDataTable` fallback.
- **Responsive Shell (`components/shell/`):** 240px expanded / 64px collapsed Quiet-Light sidebar, 56px topbar, tablet/mobile `MobileNavDrawer`, zero horizontal overflow on shell at 390px.
