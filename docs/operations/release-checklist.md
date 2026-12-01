# INFRAOS — Release Readiness Checklist

> **Production readiness status: BLOCKED** until every Open and Owner-action gate below is signed off by the project owner. INFRAOS uses synthetic demo/seed data and must never be presented as official government data.

| Gate | Status | Evidence or how to verify | Owner |
|---|---|---|---|
| CI green on `main` (API tests, web tests & build, pytest, audit) | Open | Merge PR to `main` and confirm `.github/workflows/ci.yml` passes all jobs | Me |
| Branch protection & required checks on `main` | Needs owner action | GitHub Settings -> Branches -> protect `main`, require CI checks & PR review | Me |
| Atlas indexes verified on non-production DB | Open | Run `npm run db:indexes:check` against staging/dev Atlas DB (never prod) | Me |
| Step 51 role-grant & agency-hierarchy race tests | Open | Run concurrency/race tests in CI against replica-set MongoDB and confirm green | Me |
| Email provider decision & sender configuration | Needs owner action | Choose SMTP provider; set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ADMIN_APPROVAL_EMAIL` in Render | Me |
| Null-agency Super Admin rule | Verified in code or tests | `require-authenticated.ts` & `tests/auth-agency-invariant.test.ts` enforce active agency for all authenticated accounts | Agent |
| Native Sinhala & Tamil review | Needs owner action | Review `en`/`si`/`ta` copy in dashboard, shell, and RoadSync partial-scan banner (English fallbacks remain) | Me |
| Cross-site cookie decision (`SameSite=None` on `onrender.com`) | Needs owner action | Decide custom sibling subdomains vs same-origin proxy (see Phase 7 Part F); require `application/json` unconditionally on `/auth/refresh` & `/auth/logout` | Me |
| Dependency vulnerabilities (`npm audit --omit=dev`) | Open | 11 critical/high (`next` critical -> `16.4.6` non-breaking; `mongoose`, `zod`, `shadcn`, transitive `cross-spawn`, `engine.io`, `body-parser`, `undici`); upgrade in dedicated PR | Me |
| Atlas network access, least-privilege DB user, backups & secret rotation | Needs owner action | Remove `0.0.0.0/0` for prod, restrict DB user to one DB, upgrade off free M0 (no cloud backup), test restore, rotate JWT/AI secrets | Me |
| Uptime monitoring, alerts, rollback & staging smoke run | Needs owner action | Configure health monitors (`/api/v1/health`, `/api/v1/ready`), document rollback, run `node scripts/smoke-deployed.mjs --api <url> --web <url>` against staging | Me |
| Demo-data notice present & no fabricated metrics | Verified in code or tests | Phase 3–5 foundation/shell/dashboard/chart reviews & tests (`role-dashboard.test.ts`, `chart-theme.test.ts`, `route-permission-matrix.test.ts`) | Agent |
| External AI usage documented & keys server-side only | Verified in code or tests | `apps/ai-service` uses OpenRouter + Qdrant via `AI_INTERNAL_SECRET`; zero `GEMINI_*` or AI keys in `NEXT_PUBLIC_*` (`env.ts`, `phase6-route-denials.test.ts`) | Agent |
| Web security headers on all routes | Verified in code or tests | `apps/web/next.config.ts` sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`; verified by `smoke-deployed.mjs` check #6 | Agent |
| Strict origin allowlist across HTTP, Auth & Socket.IO | Verified in code or tests | `apps/api/src/shared/http/origin.ts`, `phase6-origin.test.ts`, `phase6-missing-modules.test.ts` | Agent |
