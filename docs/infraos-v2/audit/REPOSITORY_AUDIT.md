# INFRAOS V2 — Repository & Architecture Audit

> **Phase:** 01 (Task 01) | **Audited:** 2026-12-02 | **Mode:** Read-Only Audit

## 1. Git & Branch State
- **Current branch:** `feature/phase7-deploy-release-readiness`
- **Current HEAD:** `47d0c79ab798d47760db06e925911b4ba3c0aab3`
- **Recent commits (latest 8):**
  - `47d0c79` Phase 7 deploy reconciliation, web security headers, smoke script, release checklist
  - `8cd791d` Phase 6 backend hardening, shared origin allowlist, RoadSync partial-scan accuracy, denial tests
  - `8f3a8b6` Phase 5b dark theme, motion tokens, shared table polish
  - `69b3962` Phase 5 safety, token normalization, dead code cleanup, a11y pass
  - `81a579b` Phase 4d Recharts chart kit with tokens, tests, dev preview
  - `dadb6b1` / `6c26753` / `d7404ae` Phases 4c/4b/4a module reskins
- **Working tree:** Pre-existing untracked `docs/`/`Prompts/` files + unstaged `apps/web/package.json` (Next `16.3.8 -> 16.4.6`) + updated `.github/workflows/ci.yml` (Task 04). Owner modifications preserved untouched.
- **Branches:** `main`, `development`, and historical feature branches on `origin`.

## 2. Monorepo Architecture
- **Workspaces (`package.json`):** `apps/web` (Next.js `16.4.6` App Router, React `19.2.8`, Tailwind v4), `apps/api` (Express + TypeScript + Mongoose + Socket.IO), `packages/shared-types` (raw `.ts` shared contracts), plus `apps/ai-service` (Python `3.12` FastAPI + Qdrant + OpenRouter).
- **Commands:** `dev:web`, `dev:api`, `build:web`, `build:api`, `lint:web`, `lint:api`, `type-check:web`, `type-check:api`, `test:web`, `test:api`, `db:indexes:check`, `db:seed:*`.
- **Deployment (`render.yaml`):** 3 Render Web Services (`infraos-api` free Node 22 via `tsx`, `infraos-web` Starter Node 22, `infraos-ai` free Python 3.12.7).
- **Dev Route Prod Guard (Verified):** All 5 `/dev/*` routes (`foundation`, `shell`, `charts`, `dashboard-pm`, `dashboard-roles`) call `notFound()` when `process.env.NODE_ENV === "production"`.

## 3. Architectural & Engineering Risks Identified
1. **CSS Architecture Fragmentation:** 36 CSS files (~500 KB) spanning 4 competing systems (`tokens.css` + Tailwind v4, `civic-atlas-command.css`, `mission-control*.css` [11 files], `site-plan*.css` [3 files], plus 8 per-module CSS files).
2. **Global Legacy CSS Leak:** `apps/web/src/components/auth/route-access-guard.tsx` imports `mission-control.css` and `mission-control-dashboard.css` globally on every route.
3. **Monolithic Client Components:** 15 non-landing TSX files exceed 400 lines (largest: `public-portal-client.tsx` 1,133 lines, `profile-page-client.tsx` 945, `global-command-palette.tsx` 944, `admin-agencies-page-client.tsx` 940).
4. **Dependency Vulnerabilities:** `npm audit --omit=dev` (Phase 6/7) reported 11 critical/high advisories (`next` already bumped locally to `16.4.6` in unstaged `apps/web/package.json`; `mongoose`, `zod`, `shadcn`, and transitive deps remain for a dedicated upgrade PR).
5. **Cross-Site Cookie Limitation:** `infraos-web.onrender.com` and `infraos-api.onrender.com` are cross-site under PSL (`SameSite=None`), risking Safari/Firefox/Brave refresh blocks until moved to sibling subdomains of one custom domain.
6. **Production Readiness:** Remains **BLOCKED** pending owner sign-off of `docs/operations/release-checklist.md`.
