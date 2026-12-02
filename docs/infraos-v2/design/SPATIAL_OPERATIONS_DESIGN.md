# INFRAOS V2 — Spatial Operations Edition Design Language (Phase 04)

**Date:** 2026-12-02  
**Foundation:** Phase 02 Civic Atlas Enterprise (`tokens.css`) + Phase 03 Intelligence Edition (`intelligence-primitives.tsx`).

---

## 1. Visual System Continuity
- **Light Mode:** Canvas `#F6F7F9` (`--background`), Surface `#FFFFFF` (`--surface`), Quiet-Light Sidebar `#FAFBFD`, Graphite `#14202D` (`--text`), INFRAOS Brand Orange `#FF5B00` (`--primary`), Accessible Orange `#B63D00` (`--infra-orange-text`), Hairline Border `#E2E8F0` (`--border`).
- **Dark Mode (`[data-app-theme="dark"]` strictly isolated to `AppShell`):** Canvas `#0B1018`, Surface `#141C27`, Sidebar `#101822`, Accent `#FF9A62`.
- **Typography:** Public Sans (UI), Geist Mono (project/work-request/conflict codes, coordinates, tabular figures), Noto Sans Sinhala & Noto Sans Tamil.
- **Anti-AI-Slop Discipline:** Zero decorative gradients, zero glassmorphism, zero floating buttons without real API/MapLibre backing, zero fabricated metrics or fake real-time telemetry.

---

## 2. Ten Signature Phase 04 Patterns (§8)

1. **Project Context Bar:** Persistent sticky header across all 9 Project Studio child routes (code, title, status, agency, actions, role-gated `ProjectRecordTabs`).
2. **Portfolio Explorer:** Full-width operational `DataTable` with URL-synced filter bar, density toggle, and slide-over Evidence Lens quick-view drawer.
3. **Delivery Timeline:** Dual planned-vs-actual milestone tracks with vertical Today marker and conditional dependency badges.
4. **Conflict Evidence Stack:** Left-rail structured breakdown of affected work requests, agencies, severity DNA, and spatial/temporal factors.
5. **Schedule Overlap Ribbon:** Full-width bottom parallel schedule tracks visualizing supported temporal overlap windows.
6. **Scenario Comparison Matrix:** Side-by-side table comparing Recorded Baseline vs. Simulated Run(s) with explicit `SIMULATED — NOT APPLIED` badge.
7. **Resolution Desk:** Right-rail coordination status, agency acknowledgements, optimistic-concurrency actions, and approval gates.
8. **Spatial Layer Dock:** Collapsible left GIS dock organizing real MapLibre layers, filters, presets, saved views, and data health.
9. **Infrastructure Inspector:** Resizable right-side `FeatureDrawer` (desktop) and snap-point `BottomSheet` (mobile) that preserves map camera on close.
10. **Coverage Indicator:** Explicit, honest `PartialScanBanner` / capped-results bar distinguishing complete scans, partial scans, stale data, and unavailable sources.
