# INFRAOS V2 — Design Direction Specification (Civic Atlas Enterprise)

> **Phase:** 01 (Task 03.5) | **Date:** 2026-12-02 | **Scope:** Scoped strictly to `[data-app-shell]` / `[data-app-theme="dark"]` — never alters frozen landing/auth pages.

## 1. Color System & Contrast Rules
| Token | Light Mode | Dark Mode | Contrast / Usage Rule |
|---|---|---|---|
| Canvas (`--background`) | `#F6F7F9` | `#0B1018` | App canvas; never pure `#000` in dark mode |
| Surface (`--surface`) | `#FFFFFF` | `#141C27` | Primary cards, tables, panels, popovers |
| Muted Surface (`--surface-muted`) | `#F0F2F5` | `#1B2532` | Table headers, secondary panels, skeletons |
| Primary Text (`--text`) | `#111827` | `#F1F5F9` | >= 12:1 on canvas/surface |
| Secondary Text (`--text-secondary`) | `#475569` | `#CBD5E1` | >= 4.5:1 on canvas/surface/muted |
| Border (`--border`) | `#E2E8F0` | `#2D3948` | `1px` crisp structural hairlines |
| Navigation Rail (`--sidebar`) | `#14202D` *(or quiet `#FAFBFD` if owner prefers)* | `#0B1018` | One canonical default chosen at Phase 02 gate |
| Brand Accent (`--primary`) | `#FF5B00` | `#FF7A33` | Active nav marker, primary CTA (`#111827` dark ink >= 4.5:1), focus ring |
| Accessible Orange Text (`--link`) | `#B63D00` | `#FF9A62` | >= 4.5:1 on light/dark surface |
| Verified / Success | `#166B30` on `#ECFDF3` | `#6FCF8A` on `#102A1D` | >= 4.5:1; raw brand `#279541` reserved for non-text icons/markers |
| Warning / Pending | `#6C5311` on `#FFF8E6` | `#F3C94D` on `#2C220E` | >= 4.5:1; raw brand `#FEB600` reserved for non-text markers |
| Critical / Danger | `#8C1F28` on `#FDECEE` | `#F08A92` on `#32161B` | >= 4.5:1; destructive CTA uses `#8C1F28` + `#FFFFFF` |

*(All final hex pairs must pass automated WCAG 2.2 AA assertions in `apps/web/src/lib/design/contrast.test.ts` before merging Task 05.)*

## 2. Typography
- **Primary UI:** `Public Sans` (weights `400`, `500`, `600`, `700`).
- **Technical / Numeric:** `Geist Mono` (`tabular-nums` mandatory for KPIs, IDs, project codes, coordinates, and LKR minor-unit ledgers).
- **Indic Scripts:** `Noto Sans Sinhala` & `Noto Sans Tamil` (`line-height: 1.7–1.75` for body/labels; never apply `text-transform: uppercase` to localized labels).
- **Scale:** Page Title `28–32px / -0.02em`, Section `18–20px`, Card Title `15–16px`, Body `14px / 21px`, Label `12–13px`, KPI `28–36px tabular-nums`.

## 3. Layout, Density & Motion
- **Grid:** 4px base; 12-column responsive grid; Desktop gutters `24–32px`, Mobile `16px`; Sidebar `240px` expanded / `64px` collapsed; Topbar `56px`.
- **Radius & Elevation:** Controls `8px`, structural panels `8–12px`; flat `1px` borders for inline panels; subtle shadows ONLY on floating overlays (dropdowns, popovers, dialogs, drawers, toasts).
- **Table Density:** Comfortable `44–48px` rows, Compact `36–40px` rows (preserving `>= 24×24px` WCAG 2.5.8 targets and `44px` mobile touch targets).
- **Motion:** `--motion-fast: 120ms`, `--motion-base: 160ms`, `--motion-slow: 200ms`, `--motion-ease: cubic-bezier(0.2, 0, 0, 1)`. Zero card hover scale/lift, zero route-blocking transitions, full `prefers-reduced-motion` + workspace toggle suppression.

## 4. Anti-AI-Slop Enforcement
- No decorative gradients, no glassmorphism, no neon glows, no nested cards inside cards, no oversized welcome banners, no fake live indicators, no decorative charts without real backing data.
