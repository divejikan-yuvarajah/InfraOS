# INFRAOS V2 — Quality Gates

> **Phase:** 01 (Task 04.2) | **Date:** 2026-12-02

| Gate | Command / Tool | Blocking? | Notes |
|---|---|---|---|
| **1. Type-check (Web & API)** | `npm run type-check:web` & `npm run type-check:api` | **Yes** | Zero TS errors; no `@ts-ignore` / `any` suppressions |
| **2. Lint (Web & API)** | Scoped `eslint` locally (`NODE_OPTIONS=--max-old-space-size=3072`), full in CI | **Yes** | Zero ESLint errors |
| **3. Web Unit & Contrast Tests** | `npm run test:web` | **Yes** | All WCAG AA contrast, theme, nav, dashboard, chart, banner tests pass |
| **4. API Integration & Denial Tests** | `npm run test:api` (focused locally, full suite in CI) | **Yes** | In-memory MongoDB only; never touches production Atlas |
| **5. AI Service Tests** | `python -m compileall -q apps/ai-service/app` & `pytest apps/ai-service` | **Yes** | Runs in CI on Python 3.12 |
| **6. Production Web & API Builds** | `npm run build:web` (`NODE_OPTIONS=--max-old-space-size=4096`) & `npm run build:api` | **Yes** | Bundle growth `<= +10%` unless approved; `recharts` out of root |
| **7. Dependency Audit** | `npm audit --omit=dev --audit-level=high` | Advisory -> **Yes** before prod | Currently 11 advisories tracked in `release-checklist.md` |
| **8. Protected-Page Visual Diff** | Playwright snapshot diff (after Task 02 baselines) | **Yes** | Zero unapproved visual change on `/`, `/login`, `/register`, `/si`, `/ta` |
| **9. Automated + Manual A11y** | `axe-core` + keyboard-only & 200% zoom pass | **Yes** | WCAG 2.2 AA (`4.5:1`, `3:1`, `2.4.11`, `2.5.8`) |
| **10. Staging Smoke Test** | `node scripts/smoke-deployed.mjs --api <url> --web <url>` | **Yes** before prod | Owner-executed against staging only; never run by agent on prod |
