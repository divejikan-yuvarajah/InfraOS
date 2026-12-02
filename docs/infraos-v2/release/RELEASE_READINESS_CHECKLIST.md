# INFRAOS V2 — Release Readiness Checklist

**Date:** 2026-12-03  
**Reconciles & Extends:** `docs/operations/release-checklist.md`

| Gate | Category | Status | Evidence / Blocker |
|---|---|---|---|
| Frontend TypeScript (`type-check:web`) | Quality | **PASS** | `0` errors |
| Complete Frontend ESLint (100% of `apps/web/src/`) | Quality | **PASS** | `0` errors across all 28 directory batches |
| Frontend Vitest Suite (`test:web`) | Quality | **PASS** | `100/100` files, `673/673` tests |
| Backend TypeScript, ESLint & Build (`api`) | Quality | **PASS** | `0` errors, `0` warnings |
| Backend Complete Integration Suite (`test:api`) | Quality | **PASS** | `123/124` files passed (`1` skipped `ai-live`), `1,046` passed, `0` failed |
| AI Service Compile & Pytest (`apps/ai-service`) | Quality | **PASS** | `97/97` pytest passed |
| Production Web Build (`build:web`) | Quality | **PASS** | `108/108` static pages + `25` dynamic routes built cleanly post-patch |
| Protected Pages Untouched (`/`, `/login`, etc.) | Preservation | **PASS** | `0` source lines changed; visual regression verified |
| Authenticated Chrome E2E (6 roles + RBAC + cross-agency + citizen submit/track) | Functional | **PASS** | Verified against local `MongoMemoryReplSet` + production `next start` |
| Dependency Security (`npm audit --omit=dev`) | Security | **HARDENED (0 Critical)** | Reduced `22 → 3` (`0` critical, `3` high browser-unreachable `ws` via `socket.io-client`, `0` moderate); re-verified with `15/15` core API tests + `100/100` Web tests |
| Remote Staging HTTPS Cookie & Smoke Verification | Ops | **BLOCKED** | No separate remote staging environment available locally |
| Native Sinhala/Tamil Copy & Manual Screen-Reader Audit | A11y / L10n | **OPEN (P2 / Owner)** | Requires human native-speaker & NVDA/VoiceOver sign-off |
| SMTP Provider, Atlas Backups & Branch Protection | Ops | **OPEN (Owner Action)** | External infrastructure & GitHub admin configuration |
