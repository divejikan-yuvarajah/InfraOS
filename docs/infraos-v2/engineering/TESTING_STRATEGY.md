# INFRAOS V2 — Testing Strategy

> **Phase:** 01 (Task 04.2) | **Date:** 2026-12-02

## 1. Test Pyramid & Existing Harnesses
1. **Web Unit & Accessibility Tests (`npm run test:web`, Vitest):**
   - Design tokens & WCAG AA contrast (`contrast.test.ts` — 55 tests; `chart-theme.test.ts` — 18 tests).
   - Theme & preferences (`workspace-preferences.test.ts` — 6 tests; `theme-switch.test.ts` — 3 tests).
   - Navigation & route permissions (`workspace-nav.test.ts`, `sidebar-logout.test.ts`, `route-permission-matrix.test.ts`).
   - Dashboards, badges & RoadSync banner (`role-dashboard.test.ts`, `status-badge.test.ts`, `partial-scan-banner.test.ts`).
2. **API Integration & Security Denial Tests (`npm run test:api`, Vitest + In-Memory MongoDB):**
   - Never run against production Atlas; uses `tests/helpers/mongo-memory.ts`.
   - Covers auth/epoch revocation (`auth-me.test.ts`, `auth-logout.test.ts`), agency scope (`resource-scope.test.ts`), handler denial matrix (`phase6-route-denials.test.ts`), RoadSync detection accuracy (`roadsync-detection*.test.ts`, `phase6-roadsync-accuracy.test.ts`), strict origin (`phase6-origin.test.ts`), and module coverage (`phase6-missing-modules.test.ts`).
3. **AI Service Tests (`pytest apps/ai-service`):**
   - Stateless FastAPI extraction, chunking, HMAC signature verification, fail-closed model config.
4. **Browser E2E, Visual & Accessibility Tests (Proposed — Requires Owner Approval to Add Dev Deps):**
   - **Playwright** (Chromium, Firefox, WebKit) + **`@axe-core/playwright`** running against isolated local Next.js + local/in-memory API fixtures.
   - Deterministic clock, disabled CSS transitions during snapshot capture, and zero production credentials.

## 2. Coverage Matrix
- **Viewports:** `320px` (no horizontal scroll check), `390×844`, `768×1024`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`, plus `200%` zoom.
- **Themes & Locales:** `Light` / `Dark` / `System` × `EN` / `SI` / `TA`.
- **Roles & States:** All 6 staff roles + Citizen + Anonymous/401/403/404/503 + Loading/Empty/Filtered-Empty/Error/Partial-Scan.
