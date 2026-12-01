# INFRAOS V2 — Three Original Design Concepts & Comparison

> **Phase:** 01 (Task 03.3) | **Date:** 2026-12-02 | **Interactive Concept Boards:** `docs/infraos-v2/evidence/prototypes/concept-boards.html`

## 1. Concept A — Civic Atlas Enterprise *(RECOMMENDED)*
- **Inspiration Synthesis:** Linear (calm chrome & hierarchy), Vercel Geist (typography & hairlines), Stripe (financial tabular precision), Esri ArcGIS Calcite (map-first spatial rails).
- **Visual Character:** Light neutral operational canvas (`#F6F7F9`), crisp `#FFFFFF` panels with `1px #E2E8F0` borders, deep graphite navigation rail (`#14202D`, with optional quiet-light rail toggle evaluated cleanly), restrained `#FF5B00` brand accent strictly for active indicator/primary CTA/focus, and full deep-slate dark mode (`#0B1018` canvas / `#141C27` surface). Zero gradients, zero glassmorphism.
- **Best For:** Sustained 8-hour government staff shifts, wide financial ledgers, high-contrast map overlays, and multilingual EN/SI/TA clarity.

## 2. Concept B — Infrastructure Mission Control
- **Inspiration Synthesis:** Palantir Foundry Workshop + Datadog observability + tactical GIS command systems.
- **Visual Character:** Dark-first analytical workspace (`#0B1018` default), dense multi-pane KPI ribbons, high-contrast status bands, map-centric operational HUD with persistent telemetry bar.
- **Trade-offs:** High authority for GIS/NOC rooms, but causes eye fatigue in sunlit government offices and breaks familiarity for finance clerks, auditors, and occasional approvers; weaker daylight readability for Sinhala/Tamil body prose.

## 3. Concept C — Intelligent Business Workspace
- **Inspiration Synthesis:** Attio + Notion + Linear + Supabase Studio.
- **Visual Character:** Ultra-minimal white-on-white surfaces, narrow `56px` icon-only left rail + top contextual tab strip, customizable split-pane record drawers, prominent AI Copilot bar.
- **Trade-offs:** Sleek for power-user tech teams, but icon-only navigation creates discoverability friction for occasional government approvers/inspectors, and 3-pane horizontal splits degrade poorly on `360px–390px` mobile screens and longer SI/TA labels.

## 4. Ten-Criterion Comparison Matrix (0–5 Scale)

| Criterion | Concept A (Civic Atlas Enterprise) | Concept B (Mission Control) | Concept C (Intelligent Workspace) |
|---|---:|---:|---:|
| Visual quality | **5.0** | 4.0 | 4.5 |
| Originality (non-generic) | **4.5** | 4.0 | 4.0 |
| Enterprise & GovTech suitability | **5.0** | 3.5 | 3.5 |
| Infrastructure & GIS suitability | **5.0** | **5.0** | 3.5 |
| Accessibility (WCAG 2.2 AA + SI/TA) | **5.0** | 3.5 | 3.5 |
| Ease of use across all 6 roles | **5.0** | 3.5 | 3.5 |
| Scalability across 129 routes | **5.0** | 4.0 | 4.0 |
| Implementation complexity (5 = cleanest) | **5.0** | 3.5 | 2.5 |
| Maintainability (reuses Phase 1–5b) | **5.0** | 4.0 | 3.0 |
| Performance implications | **5.0** | 4.0 | 4.0 |
| **Total (out of 50)** | **49.5** | **39.0** | **36.0** |

## 5. Recommendation
**Approve Concept A — Civic Atlas Enterprise.** It aligns directly with `MASTER_PLAN.md`, reuses 100% of the existing `components/shell`, `dashboard`, `charts`, and `tokens.css` foundation, delivers the highest WCAG 2.2 AA & EN/SI/TA legibility, and keeps implementation risk lowest across all 30 roadmap tasks.
