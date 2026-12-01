# INFRAOS V2 — Design Research & Synthesis

> **Phase:** 01 — Research, Audit & Design Exploration | **Date:** 2026-12-02  
> **Scope:** Research synthesis across dashboard UX, modern enterprise SaaS, geospatial/operational intelligence, and public-sector accessibility standards.

---

## 1. Source Availability & Verification Log
- **Accessible & Reviewed (2026-12-02):** Linear (`linear.app` + 2026 refresh / redesign process), Vercel Geist (`vercel.com/geist/introduction`, `/typography`), Stripe (`stripe.com/payments/features`), Supabase Studio tabs (`supabase.com/blog/tabs-dashboard-updates`), Attio (`attio.com`), Notion (`notion.com`), Datadog (`datadoghq.com`), Palantir Foundry Workshop (`palantir.com/docs/foundry/workshop/*`), Esri ArcGIS Calcite (`developers.arcgis.com/calcite-design-system/*`), Mapbox (`docs.mapbox.com`), IBM Carbon Data Tables (`carbondesignsystem.com/components/data-table/usage/`), GOV.UK Design System (`design-system.service.gov.uk/patterns/`), Material 3 (`m3.material.io`), W3C WCAG 2.2 (`w3.org/TR/WCAG22/`), shadcn/ui & Radix UI, Eleken, DesignRush, Setproduct, TheKitBase, AdminLTE (`admin-dashboard-design`, `saas-dashboard-design-examples`).
- **Unavailable Original Links (Documented per Master Plan §2):**
  - `dev.to/thekitbase/saas-dashboard-design-trends-in-2026-with-examples-121m` — unavailable; replaced by `thekitbase.app/blog/saas-dashboard-design-trends-2026`.
  - `adminlte.io/blog/25-best-dashboard-design-examples-for-2026-real-products-principles/` — returned 404; replaced by `adminlte.io/blog/admin-dashboard-design/` and `saas-dashboard-design-examples/`.

---

## 2. Core Principles Synthesized for INFRAOS V2

### 2.1 Calm Precision & Attention Hierarchy (Linear, Vercel Geist)
- **Principle:** *"Don't compete for attention you haven't earned."* Navigation chrome should be visually quiet so primary operational data, exceptions, and map overlays command immediate attention.
- **Typography-First Structure:** Replace nested cards and decorative containers with mathematical typographic scale (`400/500/600/700`), tight heading tracking (`-0.02em`), open body leading (`1.5`, Indic `1.7`), and `tabular-nums` on every metric, code, and LKR amount.
- **Component-First Migration:** Define exact component behavior (loading, empty, filtered-empty, error, keyboard, focus) before migrating pages.

### 2.2 Operational & Spatial Workspaces (Palantir Foundry, Esri Calcite, Mapbox)
- **Map as Focal Anchor:** On InfraMap and RoadSync conflict views, the map canvas owns the primary viewport; controls live in collapsible `260–300px` left rails and `320–380px` right contextual inspector drawers.
- **Progressive Disclosure:** Clicking a table row or map feature opens a non-obstructive side inspector instead of full-screen modal interruptions.
- **Object Counts & Muted Basemaps:** Always display explicit record counts in table headers; keep basemaps neutral/muted so active infrastructure corridors and conflict markers stand out cleanly.
- **Density Discipline:** Limit primary visible components per dashboard view (~8–10 max) and preserve 30–40% structural breathing room.

### 2.3 Financial Precision & Contextual Tabs (Stripe, Supabase, Attio, Datadog)
- **Stripe Reconciliation:** Exact minor-unit currency (`LKR`), clear status transitions, drawer-based payment inspection, and unmistakable maker-checker approval separation.
- **Supabase Contextual Tabs:** Keep the primary sidebar shallow; move sub-modules (Projects' 11 sub-routes, RoadSync's 6 views) into contextual in-page tabs while preserving every deep URL.
- **Datadog Observability Honesty:** Show real timestamps, freshness, partial-scan flags, and degraded-service banners — never fake green "live" dots.

### 2.4 Enterprise Tables, Public Forms & WCAG 2.2 AA (IBM Carbon, GOV.UK, W3C)
- **IBM Carbon Tables:** Unified toolbar (search, active filter chips + Clear All, sort indicators, density, pagination), sticky headers, and skeleton rows instead of spinners.
- **GOV.UK Citizen Patterns:** Single-task progressive disclosure on `/portal/report`, top-of-form Error Summary linking to inline `aria-describedby` errors, explicit review-and-confirm step, and plain-language tracking reference.
- **WCAG 2.2 AA Mandates:** `Focus Not Obscured (SC 2.4.11)` under sticky headers/topbars; `Target Size Minimum 24×24 CSS px (SC 2.5.8)` (prefer `44×44px` on mobile/field inspection controls); `3:1` UI/focus/chart contrast and `4.5:1` normal text contrast.

---

## 3. Anti-Patterns Explicitly Rejected (Never Copy)
- Marketing hero gradients, neon glows, glassmorphic cards, or decorative KPI sparklines without real time-series data.
- Deep multi-level accordion sidebars (AdminLTE legacy style) or 3-pane desktop-only layouts that break at `360px–390px` or with Sinhala/Tamil text expansion.
- Icon-only unlabeled navigation bars for occasional government approvers and field inspectors.
- Auto-submitting AI Copilot actions or hiding permission/scope boundaries behind client-only toggles.
