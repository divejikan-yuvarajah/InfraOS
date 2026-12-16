# INFRAOS — Agent Working Rules

INFRAOS is the National Infrastructure Intelligence & Coordination Platform for Sri Lanka: an npm workspaces monorepo comprising a Next.js App Router frontend (`apps/web`), an Express + TypeScript modular-monolith API (`apps/api`), a stateless Python FastAPI AI service (`apps/ai-service`), MongoDB + GeoJSON, Qdrant, and shared TypeScript contracts (`packages/shared-types`). It is an academic/portfolio project using synthetic demonstration data and must never be presented as official government data.

The rules in `CLAUDE.md` apply to every agent, not only Claude Code — read it first.

For NEXUS work, read `docs/nexus/NEXUS_CONTEXT.md` and `docs/nexus/PROGRESS.md` before anything else.

## Environment & Shell
- Host OS is **Windows** using **PowerShell** (`pwsh`). Use PowerShell syntax in all commands.
- Use Node 22 LTS (`.nvmrc`) and npm 10+ workspaces only — never introduce Yarn or pnpm lockfiles.

## Hard Rules Summary
- **Authorization & Integrity:** Enforce authentication, RBAC, agency/resource scope, approval segregation, and audit logging exclusively in `apps/api`. UI hiding is never authorization. No Next.js API routes.
- **No Fabricated Data:** Never invent metrics, figures, trends, citations, or "live" indicators. Unknown or unavailable states must be shown honestly. Reported 100% is not officially verified; financial figures remain provisional.
- **No Production Atlas:** Never run tests, demos, seeds, resets, or migrations against production MongoDB Atlas. Use isolated local MongoDB or `MongoMemoryReplSet` with synthetic fixtures only. Never print or commit secrets.
- **No Git Writes Without Approval:** Never create/switch branches, stage, commit, push, merge, tag, or deploy without explicit owner approval. Never run `git add .`, `git reset`, `git stash`, `git clean`, or force-push.
- **Resource Discipline:** Run **one heavy command at a time** (never run API + web test suites, builds, or browser runners in parallel). Do not run full regressions for small edits.
- **Approvals Gate:** Stop and ask before adding any new database collection, index, permission, schema change, dependency, or demo seed extension unless already recorded as approved in `docs/nexus/PROGRESS.md`.

## Standard Report Format
At the end of every task or phase, report:
**Task** | **Status** (`PASS` / `PARTIAL` / `BLOCKED`) | **Implemented** | **Files changed** | **Checks** (exact commands, exit codes, counts) | **Deferred checks** | **Preview** (URL only if running) | **Issues** (genuine only) | **Approvals needed** | **Git** (no writes unless authorized) | **Next** (name next phase; do not start it).

For NEXUS phases, append the same summary to `docs/nexus/PROGRESS.md`.
