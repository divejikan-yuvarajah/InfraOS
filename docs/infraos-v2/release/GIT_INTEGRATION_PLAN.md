# INFRAOS V2 — Git Integration Plan

**Date:** 2026-12-03  
**Current Branch:** `feature/infraos-v2-phase07-release-readiness`  
**Current HEAD:** `51bbd1d` (`feat(web): complete Phase 06 civic governance, operations and citizen workspaces`)  
**Target Integration Branch:** `main`  
**Status:** Prepared for owner review — **no Git staging, committing, pushing, merging, tagging, or deployment has been executed.**

---

## 1. Branch Topology & Ancestor Verification

| Comparison | Result | Interpretation |
|---|---|---|
| `HEAD` vs `origin/main` | `0` behind, `25` ahead | Clean fast-forward / linear history over `origin/main`; zero merge conflicts expected against `main`. |
| `HEAD` vs `origin/development` | `13` behind, `11` ahead | `origin/development` diverged prior to V2; do **not** blindly merge `development` into this branch. Target `main` directly via PR. |
| Linear V2 Phase Commits on Branch | `fb239f2` (Phase 01) → `93be10f` (Phase 02) → `a7a462d` (Phase 03) → `ef9f5a8` (Phase 04) → `1d47e35` (Phase 05) → `51bbd1d` (Phase 06) | All six prior V2 phases are cleanly preserved in linear history. |

---

## 2. Working Tree Classification

### A. V2 Release Hardening, Phase 07 & Enhancement Files (**Include in Commits**)

| Commit Group | Files | Purpose |
|---|---|---|
| **1. Security & Dependency Patch** | `apps/web/package.json`, `package-lock.json` | Next.js `16.4.6` + safe `npm audit fix` reducing `npm audit --omit=dev` from `22` (`1` critical, `13` high, `8` moderate) to `3` (`0` critical, `3` high, `0` moderate). |
| **2. Phase 07 Token Cleanup & UI Polish** | `apps/web/src/components/admin/admin-agencies-page-client.tsx`, `apps/web/src/components/admin/admin-roles-page-client.tsx`, `apps/web/src/components/admin/admin-users-page-client.tsx`, `apps/web/src/components/auth/global-command-palette.tsx`, `apps/web/src/components/shell/app-shell.tsx`, `apps/web/src/components/projects/project-dashboard.tsx`, `apps/web/src/components/projects/project-overview-client.tsx`, `apps/web/src/styles/tokens.css` | Eliminated last 4 legacy M3 tokens; fixed `<main>` horizontal overflow & left-edge clipping; added Civic Atlas Graphite/Obsidian sidebar surface (`55/55` WCAG AA contrast); fixed Project Overview `/roadsync/work-requests` route & added real-DB Recharts telemetry charts. Zero protected pages modified. |
| **3. Demo Seed Expansion** | `apps/api/src/database/seeds/demo/seed-demo.ts`, `apps/api/src/database/seeds/demo/seed-operational-coverage.ts` | Idempotent synthetic operational coverage (`RegistrationRequest`, `SystemAlert`, `Notification`, `AuditLog`) for isolated local/demo databases; verified `6/6` seed tests passing. |
| **4. Phase 07 & Final Hardening Documentation & Evidence** | `docs/infraos-v2/design/FINAL_DESIGN_SYSTEM_SPEC.md`, `docs/infraos-v2/design/FINAL_VISUAL_AUDIT.md`, `docs/infraos-v2/engineering/*`, `docs/infraos-v2/release/*`, `docs/infraos-v2/reviews/INFRAOS_V2_FINAL_ASSESSMENT.md`, `docs/infraos-v2/reviews/PHASE_07_COMPLETION_REPORT.md`, `docs/infraos-v2/evidence/phase-06/enhanced/`, `docs/infraos-v2/evidence/phase-07/` | Complete Phase 07 + Final Hardening verification reports, security audit, test matrix, release checklists, and genuine Chrome screenshots. |

### B. Explicitly Excluded Files (**DO NOT COMMIT** in V2 Release PR)

| Path | Reason for Exclusion |
|---|---|
| `Prompts/*` (11 untracked files) | Local working prompts — not repository product source or formal documentation. |
| `docs/Template and doc/*` (modified & untracked `.pptx`, `.pdf`, `.docx`, `.md`, `.csv`) | External presentation/report materials outside INFRAOS V2 release scope. |
| `apps/web/AGENTS.md` | Local owner-edited agent instructions; review separately if desired. |
| `apps/web/tsconfig.json` | Auto-formatted by Next.js during local `.next-e2e` build (added `.next-e2e/types/**/*.ts`). Recommended: revert with `git checkout -- apps/web/tsconfig.json` before committing. |

---

## 3. Recommended Commit Sequence (Owner-Executed PowerShell)

```powershell
# 0. Optional hygiene: discard local .next-e2e tsconfig auto-edit
git checkout -- apps/web/tsconfig.json

# 1. Commit dependency security updates (0 critical prod advisories)
git add apps/web/package.json package-lock.json
git commit -m "chore(deps): apply safe security patches (0 critical prod advisories)"

# 2. Commit Phase 07 UI polish, overflow fixes, sidebar theme, and demo seed coverage
git add `
  apps/web/src/components/admin/admin-agencies-page-client.tsx `
  apps/web/src/components/admin/admin-roles-page-client.tsx `
  apps/web/src/components/admin/admin-users-page-client.tsx `
  apps/web/src/components/auth/global-command-palette.tsx `
  apps/web/src/components/shell/app-shell.tsx `
  apps/web/src/components/projects/project-dashboard.tsx `
  apps/web/src/components/projects/project-overview-client.tsx `
  apps/web/src/styles/tokens.css `
  apps/api/src/database/seeds/demo/seed-demo.ts `
  apps/api/src/database/seeds/demo/seed-operational-coverage.ts
git commit -m "feat(v2): finalize Phase 07 UI polish, real-DB telemetry charts, and demo seed coverage"

# 3. Commit Phase 07 & Final Release Hardening reports and browser evidence
git add `
  docs/infraos-v2/design/FINAL_DESIGN_SYSTEM_SPEC.md `
  docs/infraos-v2/design/FINAL_VISUAL_AUDIT.md `
  docs/infraos-v2/engineering/ `
  docs/infraos-v2/release/ `
  docs/infraos-v2/reviews/INFRAOS_V2_FINAL_ASSESSMENT.md `
  docs/infraos-v2/reviews/PHASE_07_COMPLETION_REPORT.md `
  docs/infraos-v2/evidence/phase-06/enhanced/ `
  docs/infraos-v2/evidence/phase-07/
git commit -m "docs(release): add Phase 07 verification, hardening report, and git integration plan"

# 4. Verify working tree only contains intentionally excluded owner files
git status --short

# 5. Push feature branch for PR review (never force-push)
git push -u origin feature/infraos-v2-phase07-release-readiness
```

---

## 4. Pull Request & Merge Strategy

- **Base Branch:** `main`
- **Compare Branch:** `feature/infraos-v2-phase07-release-readiness`
- **Suggested PR Title:** `INFRAOS V2 — Civic Atlas Enterprise (Phases 01–07 + Final Release Hardening)`
- **Required CI Checks (`.github/workflows/ci.yml`):**
  1. `web` (`type-check:web`, `lint:web`, `test:web`, `build:web`)
  2. `api` (`type-check:api`, `lint:api`, `test:api`, `build:api`)
  3. `ai-service` (`compileall`, `pytest`)
- **Recommended Merge Strategy:** **Merge commit** (preserves all individual Phase 01–07 commit boundaries and audit trail) or **Rebase and merge** (linear history). Avoid squashing all 7 phases into one opaque commit.
- **Suggested Release Tag (after merge & CI green on `main`):**
  ```powershell
  git checkout main
  git pull origin main
  git tag -a v2.0.0-rc.1 -m "INFRAOS V2 Release Candidate 1 (Civic Atlas Enterprise — hardened)"
  git push origin v2.0.0-rc.1
  ```

---

## 5. Rollback Strategy

- **Before merge:** Close PR or revert individual commits on `feature/infraos-v2-phase07-release-readiness`.
- **After merge commit into `main`:** Run `git revert -m 1 <merge-commit-sha>` on `main` and push (never `git reset --hard` on `main`).
- **Database safety:** Zero schema migrations or production database changes were made in INFRAOS V2; rollback is purely stateless code/build reversion.
