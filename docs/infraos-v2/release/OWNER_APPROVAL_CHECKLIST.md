# INFRAOS V2 — Owner Approval Checklist

**Date:** 2026-12-03  
**Branch:** `feature/infraos-v2-phase07-release-readiness`

Before merging, tagging, or deploying INFRAOS V2, the project owner must review and explicitly approve:

- [ ] Review `reviews/PHASE_07_COMPLETION_REPORT.md`, `reviews/INFRAOS_V2_FINAL_ASSESSMENT.md`, `release/FINAL_HARDENING_REPORT.md`, and `release/GIT_INTEGRATION_PLAN.md`.
- [ ] Approve and execute the owner-run Git commit & push sequence in `release/GIT_INTEGRATION_PLAN.md` (excluding `Prompts/`, `docs/Template and doc/`, `apps/web/AGENTS.md`, and local `.next-e2e` `tsconfig.json` formatting) and open the PR into `main`.
- [ ] Configure GitHub Branch Protection on `main` requiring `web`, `api`, and `ai-service` CI jobs.
- [ ] Review `engineering/DEPENDENCY_SECURITY_REPORT.md` (`22 → 3` prod advisories, `0` critical; track upstream `socket.io-client`/`ws` fix and future `vitest@5` dev upgrade).
- [ ] Decide cross-site cookie topology for Render (`SameSite=None` sibling subdomains vs. same-origin proxy) before enabling `NEXT_PUBLIC_AUTH_LOGIN_ENABLED=1` in staging/production.
- [ ] Provision a separate remote staging environment and run `node scripts/smoke-deployed.mjs` + signed-in HTTPS browser verification.
- [ ] Complete native Sinhala & Tamil copy sign-off and manual screen-reader accessibility testing prior to any public government release.
- [ ] Onboard an approved SMTP provider and MongoDB Atlas backup/least-privilege/IP-allowlist hardening prior to real production data.
