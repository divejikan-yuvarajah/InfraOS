# INFRAOS V2 — Staging & Production Deployment Plan

**Date:** 2026-12-03  
**Blueprint:** `render.yaml` (`infraos-api`, `infraos-web`, `infraos-ai`)  
**Policy:** No automated deployment is executed by the agent. Owner approval and explicit staging validation are mandatory before any live rollout.

## 1. Pre-Deployment Prerequisites
1. Merge `feature/infraos-v2-phase07-release-readiness` via PR only after `.github/workflows/ci.yml` (`web`, `api`, `ai-service`) passes on GitHub.
2. Patch the production dependency advisories listed in `DEPENDENCY_SECURITY_REPORT.md` in a dedicated PR before any real-data production rollout.
3. Verify MongoDB Atlas indexes against a **non-production staging database** (`npm run db:indexes:check`).
4. Confirm redacted environment variables from `ENVIRONMENT_CONFIGURATION.md` are set in Render Dashboard (`sync: false` secrets never stored in Git).

## 2. Deployment Order (Staging First, Never Direct to Prod)
1. **Deploy `infraos-ai` (Optional):** Verify `GET /health` returns `200`.
2. **Deploy `infraos-api`:** Verify `GET /api/v1/health` returns `200` and `FRONTEND_ORIGIN` matches the exact web origin (no trailing slash).
3. **Deploy `infraos-web`:** Confirm `NEXT_PUBLIC_API_BASE_URL` (no `/api/v1` suffix) and `NEXT_PUBLIC_AUTH_LOGIN_ENABLED` are set at build time (`npm ci && npm run build -w @infraos/web`).
4. **Run Deployed Smoke Check:**
   ```bash
   node scripts/smoke-deployed.mjs --api https://<staging-api> --web https://<staging-web>
   ```
5. **Signed-In Staging Browser Check:** Verify login, `SameSite=None; Secure; HttpOnly` refresh cookie across reload, logout, role denials, and citizen `/portal/report` -> `/portal/track`.
