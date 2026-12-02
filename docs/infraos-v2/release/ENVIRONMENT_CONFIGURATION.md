# INFRAOS V2 — Redacted Environment Variable Configuration

**Date:** 2026-12-03  
**Security Rule:** Zero actual secret values or production URIs are recorded in this document.

| Variable | Service | Purpose | Required | Scope | Secret? | Validation / Notes |
|---|---|---|---|---|---|---|
| `NODE_ENV` | `infraos-api` | Runtime mode (`development`/`test`/`production`) | Yes | All | No | Must be `test` for isolated in-memory tests |
| `PORT` | `infraos-api` | HTTP listening port | Yes | All | No | Provided automatically by Render |
| `API_PREFIX` | `infraos-api` | API route prefix (`/api/v1`) | Yes | All | No | Must match web client paths |
| `FRONTEND_ORIGIN` | `infraos-api` | Strict CORS & cookie origin allowlist | Yes | All | No | Exact origin, no trailing slash (e.g. `https://infraos-web.onrender.com`) |
| `MONGODB_URI` | `infraos-api` | MongoDB connection string | Yes | Staging/Prod | **YES** | Never set in CI; use `MongoMemoryReplSet` locally |
| `MONGODB_DB_NAME` | `infraos-api` | Target database name | Yes | All | No | Separate DB per environment |
| `ACCESS_TOKEN_SECRET` | `infraos-api` | JWT access signing key (`>=32` chars) | Yes | All | **YES** | Independent high-entropy secret; rotate on incident |
| `REFRESH_TOKEN_SECRET` | `infraos-api` | Refresh token signing key (`>=32` chars) | Yes | All | **YES** | Independent from `ACCESS_TOKEN_SECRET` |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | `infraos-api` | Token lifetimes (`15m` / `7d`) | Yes | All | No | — |
| `AI_BASE_URL` | `infraos-api` | FastAPI AI service origin | Optional | Staging/Prod | No | AI UI reports unavailable cleanly when unset |
| `AI_INTERNAL_SECRET` | `infraos-api` & `infraos-ai` | Shared HMAC/bearer secret between Express & FastAPI | Conditional | Staging/Prod | **YES** | Must match across both services |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ADMIN_APPROVAL_EMAIL` | `infraos-api` | Transactional email delivery | Optional (Required for Prod) | Prod | **YES** | Unconfigured in demo; activation/reset emails stay disabled |
| `NEXT_PUBLIC_API_BASE_URL` | `infraos-web` | Browser-safe API origin (no `/api/v1` suffix) | Yes | All | No | Baked at Next.js build time; HTTPS required for prod login |
| `NEXT_PUBLIC_AUTH_LOGIN_ENABLED` | `infraos-web` | Production login gate (`1` or `0`) | Yes | All | No | Stays preview unless `1` + HTTPS API origin |
| `OPENROUTER_API_KEY` | `infraos-ai` | External LLM provider key | Conditional | Staging/Prod | **YES** | Server-side only; never exposed to browser |
| `QDRANT_URL`, `QDRANT_API_KEY` | `infraos-ai` | Qdrant vector store endpoint & key | Conditional | Staging/Prod | **YES** | Server-side only |
