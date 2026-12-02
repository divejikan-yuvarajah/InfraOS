# INFRAOS V2 — Rollback Plan

**Date:** 2026-12-03

## 1. Immediate Application Rollback (Render)
1. **Frontend (`infraos-web`):** Open Render Dashboard -> `infraos-web` -> **Events / Deploys** -> click **Rollback to this deploy** on the last known-good commit.
2. **Backend (`infraos-api`):** Roll back `infraos-api` to the matching commit if API regressions occur. (Phase 01–07 UI modernization introduced **zero** breaking database schema or API contract migrations.)
3. **Emergency Login Kill-Switch:** Set `NEXT_PUBLIC_AUTH_LOGIN_ENABLED=0` on `infraos-web` and trigger a clean rebuild to immediately force preview-only mode if an auth or cookie issue is detected in staging/production.

## 2. Verification After Rollback
- Confirm `GET /api/v1/health` returns `200`.
- Confirm `/` and `/login` render cleanly without errors.
- Confirm `node scripts/smoke-deployed.mjs --api <url> --web <url>` passes.
- If a credential/session incident triggered rollback, rotate `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` in Render Dashboard to invalidate all active sessions immediately.
