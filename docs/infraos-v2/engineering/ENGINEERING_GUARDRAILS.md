# INFRAOS V2 — Engineering Guardrails & Readiness Assessment

> **Phase:** 01 (Task 04.1) | **Date:** 2026-12-02 | **Production Status:** BLOCKED until owner signs off `docs/operations/release-checklist.md`.

## 1. Current Engineering Posture (Verified)
- **CI Workflow (`.github/workflows/ci.yml`):** Upgraded in Task 04 (uncommitted) to 4 parallel jobs (`web`, `api`, `ai-service`, `security-audit`) with `permissions: contents: read` and concurrency cancellation.
- **Security Headers (`apps/web/next.config.ts`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: geolocation=(self), camera=(self), microphone=(), payment=(), usb=(), interest-cohort=()`. CSP deferred to Report-Only phase.
- **Origin Allowlist (`apps/api/src/shared/http/origin.ts`):** Strict single-origin validator shared by Express CORS, Auth CSRF, and Socket.IO (`realtime.ts` no longer falls back to `origin: true`).
- **Smoke Script (`scripts/smoke-deployed.mjs`):** Zero-dependency Node 22+ read-only verifier covering 8 checks (cold-start health, ready, public summary, 401 unauth gate, CORS preflight, web security headers, `/dashboard` gate, optional AI `/health` + unsigned `/ready`).
- **Environment Hygiene:** `.env.example`, `apps/api/.env.example`, `render.yaml`, and `docs/setup/deploy-render.md` reconciled across all 3 services (`infraos-api`, `infraos-web`, `infraos-ai`) with zero leaked emails or phantom vars.

## 2. Open Engineering Risks (Tracked Separately from UI Redesign)
1. **Cross-Site Refresh Cookie (`SameSite=None` on `onrender.com`):** Safari/Firefox/Brave block third-party cookies across PSL subdomains. Recommended fix: custom domain with sibling subdomains (`app.<domain>` + `api.<domain>`) + unconditional `Content-Type: application/json` on `POST /auth/refresh` and `POST /auth/logout`.
2. **Dependency Vulnerabilities (`npm audit --omit=dev`):** 11 critical/high advisories (`next` already bumped locally to `16.4.6` in unstaged `apps/web/package.json`; `mongoose`, `zod`, `shadcn`, and transitive deps need a dedicated upgrade PR).
3. **API Runtime Memory:** `infraos-api` runs `tsx src/server.ts` because `@infraos/shared-types` ships raw `.ts`. Compiled JS build path needed before production traffic.
4. **Atlas Security & Backups:** Remove `0.0.0.0/0` for production, move off free M0 (no cloud backup), test restore, verify indexes via `npm run db:indexes:check` against staging.
5. **Zero Unnecessary Dependencies Rule:** Do not install new UI frameworks or CSS libraries; evaluate Playwright + `@axe-core/playwright` as dev-only test dependencies in a separate owner-approved PR.
