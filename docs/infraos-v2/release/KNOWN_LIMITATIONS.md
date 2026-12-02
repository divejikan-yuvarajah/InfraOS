# INFRAOS V2 — Known Limitations & Future Roadmap

**Date:** 2026-12-03

## 1. Documented Limitations (Honest Scope Boundaries)
1. **Academic / Portfolio Status:** INFRAOS uses synthetic demonstration data and is **not** an official government system or certified to process real citizen/government records.
2. **Remote Staging Verification:** **BLOCKED** — no separate authorized staging environment was available during local Phase 07 execution; local production-mode (`next start`) verification does not replace remote staging cookie/TLS validation.
3. **Remaining Transitive Dependency Advisories:** Safe `npm audit fix` eliminated `19/22` production advisories (`0` critical, `0` moderate). `3` high advisories remain in one transitive chain (`socket.io-client → engine.io-client → ws`, `GHSA-37g9-w4hg-h9qr`, browser-unreachable; fixing via `--force` would breaking-downgrade `socket.io-client` to `4.2.0`). Dev-only `vitest@3` transitive advisories (`2` critical `tinypool`, `1` moderate `@vitest/mocker`) require a future `vitest@5` major upgrade.
4. **Manual Screen-Reader Audit:** Automated contrast (`55/55`) and landmark checks pass, and keyboard/reflow checks were performed, but manual NVDA/JAWS/VoiceOver testing has **not** been executed.
5. **Native Sinhala & Tamil Translation Sign-Off:** Draft `si` and `ta` strings marked `// unverified-draft` require native-speaker review before public launch.
6. **Transactional Email Delivery:** No production SMTP provider is configured; staff activation and password-reset emails remain disabled in demo mode.
7. **Service Telemetry:** `/admin/system` probes `/api/v1/health` point-in-time responsiveness only; database/queue readiness and historical uptime % are intentionally marked `Not instrumented`.
8. **Cross-Browser Coverage:** Verified in real headless Chrome via CDP; Firefox and WebKit browser runs were not executed locally.

## 2. Recommended Future Roadmap
- Dedicated dependency-patch PR (`mongoose`, `zod`, move `shadcn` CLI to `devDependencies`).
- Remote staging deployment + signed-in HTTPS cookie & CSP verification.
- Native Sinhala/Tamil copy review and manual NVDA/VoiceOver accessibility audit.
- Transactional SMTP provider onboarding + MongoDB Atlas backup/restore drill.
