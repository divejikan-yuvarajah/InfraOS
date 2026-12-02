# INFRAOS V2 — Final Application Security Review (OWASP ASVS-Aligned Checklist)

**Date:** 2026-12-03  
**Disclaimer:** This is an engineering security review using applicable OWASP ASVS controls — not a formal third-party penetration test or government security certification.

---

## 1. Security Domain Assessment

| Domain | Controls Verified | Evidence | Remaining Risk / Owner Action |
|---|---|---|---|
| **Authentication & Sessions** | `bcryptjs` hashing, `httpOnly` + `Secure` + `SameSite=None` refresh cookie (`Path=/api/v1/auth`), refresh token rotation & replay detection, credential-epoch revocation on logout/disable/reset, strict origin allowlist (`FRONTEND_ORIGIN`), generic `401` anti-enumeration | `auth-session.test.ts`, `auth-logout.test.ts`, `auth-me.test.ts`, `phase6-origin.test.ts`, live Chrome login/refresh/logout | Cross-site cookie policy on `onrender.com` (custom sibling subdomains vs. same-origin proxy) requires owner decision before production login |
| **Authorization & Tenant Isolation** | Server-side RBAC + agency scoping across all 6 staff roles, active-agency invariant, cross-agency `404` anti-enumeration, role hierarchy & last-super-admin protection | `permission-authorization.test.ts`, `resource-scope.test.ts`, `admin-users.test.ts`, `admin-roles.test.ts`, live Chrome `INSPECTOR -> 403` & `AGENCY_OFFICER -> 404` | Full adversarial project-write vs. concurrent revocation race suite remains an open P0/P1 production gate |
| **Audit & Sensitive Data** | Append-only audit records, backend DTO projections exclude `passwordHash`/tokens, frontend recursive `redactSensitiveFields` defense-in-depth on `/admin/audit-logs` | `admin-users.test.ts`, `profile-self-service.test.ts`, `phase06-civic-governance.test.ts` | Ensure log retention/export governance before real citizen/government data |
| **Financial Integrity** | Maker-checker separation, self-approval denial, optimistic concurrency revision checks, provisional PAID disclosures | `finance-permissions.test.ts`, `finance-rules.test.ts`, `finance-api.test.ts` | No live bank settlement integration (provisional records only) |
| **File & Document Security** | Upload MIME/size validation, authenticated blob downloads, cross-agency document isolation | `documents-validation.test.ts`, `documents-access.test.ts`, `documents-upload.test.ts` | Configure dedicated object storage + malware scanning before real production |
| **Citizen Privacy** | Public-safe endpoints only on `/portal*`, honeypot field, one-time tracking secret with anti-enumeration error, strict separation of internal staff notes vs. public updates, coarsened map coordinates | `public-cache.test.ts`, live Chrome `ISS-2026-000001` submit & track E2E | Never commit or display real citizen PII or tracking secrets |
| **AI Security** | Server-side `AI_INTERNAL_SECRET` between Express and FastAPI, zero AI keys in `NEXT_PUBLIC_*`, allow-list Qdrant retrieval filtering, prompt-injection/red-team tests, human-review boundary | `apps/ai-service` `97/97` pytest (`test_auth.py`, `test_index_search.py`), `ai-safety-boundaries.test.ts`, `copilot-redteam.test.ts` | Live external LLM provider requires formal data-governance approval before real data |
| **Security Headers** | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `poweredByHeader: false`, Helmet on Express | `apps/web/next.config.ts`, `apps/api/src/app.ts` | Strict `Content-Security-Policy` should be tested in staging with MapLibre workers before enforcement |
| **Supply Chain (`npm audit`)** | Read-only production audit executed (`22` advisories: `1` critical `cross-spawn`, `13` high) | `DEPENDENCY_SECURITY_REPORT.md` | **P1 for Real Production** — patch in dedicated dependency PR |
