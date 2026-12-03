# INFRAOS V2 — Intelligence Plus Pro: Component & Interaction Specification

**Date:** 2026-12-03  
**Principle:** Extend existing INFRAOS primitives (`apps/web/src/components/dashboard/intelligence-primitives.tsx`, `apps/web/src/components/charts/`, `apps/web/src/components/projects/project-record-tabs.tsx`) rather than duplicating component hierarchies or introducing unapproved packages.

---

## 1. Shared Composition Vocabulary (9 Core Primitives)

| Primitive Role | Existing INFRAOS Component to Extend | Structural & Accessibility Contract |
|---|---|---|
| **ContextHeader** | `AtlasContextBar` | Single compact header region (`≤72px` desktop): title (`h1`, `26–30px`), scope/role badge, freshness timestamp, **1 primary authorized CTA**, and a grouped `More Actions` overflow menu (`aria-haspopup="menu"`). Never renders duplicate `h1`s or un-gated action buttons. |
| **MetricBand** | `SignalStrip` | 3–5 role-tuned metrics in an adaptive `minmax(0,1fr)` grid (`tabular-nums` values, explicit unit/label, provisional/verified qualifier). Never forces 8 cramped tiles into one row. |
| **InsightPanel** | `ChartCard` + `charts/lazy.tsx` | Restrained `220–280px` Recharts visual + inline legend + keyboard-accessible `Data Table` toggle (`ChartDataTable`) + explicit scope/as-of caption. |
| **ActionQueue** | `DecisionRail` / `ActionQueue` | Prioritized operational queue with `44–52px` rows, status pill (icon + text), direct authorized action button, and compact empty state with next step. |
| **EvidenceLens** | Contextual Slide-Over Drawer (`Sheet` / `Dialog`) | Right-side inspector (`420–520px` desktop, bottom sheet on mobile) keeping the user anchored in their register/timeline; `Esc` dismiss + focus return to trigger element. |
| **ConnectedRecordStrip** | Lower-grid related cards (`ProjectContractorsCard`, `ProjectAssetsCard`, `LinkedDocumentsPanel`) | Unified compact strip linking Contractors, Inspections, Assets, Documents, and Audit Activity with permission-gated links and count badges. |
| **AdaptiveRegister** | `OperationalRegister` + TanStack Table | Sticky `thead` (`z-index: 1`), sticky first column (`tbody th`), `tabindex="0"` scrollable region (`role="region"` + `aria-labelledby`), and `@container (width < 600px)` stacked card transformation with injected `::before` labels (per `modern-web-guidance` `responsive-table`). |
| **ScheduleRibbon** | `DeliveryTrackList` | Horizontal time-scaled milestone track: dual-layer planned vs completed bar, diamond milestone markers, labeled **As-Of / Today** vertical line, and explicit non-clamped overrun badge when `>100%`. |
| **DataState** | `ChartState` + shared empty/error states | Distinct, honest visual states for `loading` (stable geometry skeleton, zero CLS), `empty` (explanation + authorized CTA), `sparse`, `withheld` (permission scoped), `unavailable` (retry), and `error` (accessible `role="alert"`). |

---

## 2. Project Studio Tab Bar Specification (`project-record-tabs.tsx`)

Addresses the P1 tab clipping defect (`overflow-x-auto no-scrollbar` silently hiding `Finance` and `Risk` tabs):
- **Single-Row Scrolling with Edge Fades (per `modern-web-guidance` `tabs`):** Keep all tabs on a single horizontal row (`flex: none` on items, `scroll-snap-type: inline proximity`, `scroll-padding-inline: 2.5rem`).
- **Scroll Affordance:** Progressive-enhancement CSS scroll-driven edge fades (`@property --fade-start`, `@property --fade-end`, `animation-timeline: scroll(self inline)`) with an `IntersectionObserver` fallback toggling `.more-start` / `.more-end` classes when scroll-driven animations are unsupported, plus accessible `<` / `>` scroll buttons when overflowing.
- **Active Tab Indicator (WCAG 1.4.1):** Never rely on color alone — render a `3px` bottom border via `::after` pseudo-element (`border-block-end: 3px solid var(--brand-primary)`) driven by `aria-current="page"` / `aria-selected="true"` so Forced Colors Mode preserves the active indicator.
- **Auto-Reveal Active Tab:** Call `scrollIntoView({ block: 'nearest', inline: 'nearest' })` on route change so the active tab is always visible.

---

## 3. Motion, Reduced Motion & Interaction Rules

- **Transitions:** CSS transitions `120–180ms ease-out` for hover/state changes, `180–240ms` for drawer/panel reveals. Wrap all transitions in `@media (prefers-reduced-motion: no-preference)`.
- **No Fake Loading / Decorative Motion:** Zero synthetic shimmer delays, zero decorative animated graphs, zero unrequested animation libraries.
- **Form & Citizen Error Recovery (GOV.UK + Vercel Guidelines):** Keep submit buttons enabled during typing, display accessible `role="alert"` Error Summary at top with focus shift and field links on validation error, preserve user input on failure, and prefer inline help text over hidden hover tooltips.
