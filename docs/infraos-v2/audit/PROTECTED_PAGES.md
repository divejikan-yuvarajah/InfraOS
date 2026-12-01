# INFRAOS V2 — Protected Pages & Frozen Assets Contract

> **Phase:** 01 | **Date:** 2026-12-02 | **Enforcement:** Strict — Any unapproved visual or functional regression blocks release.

## 1. Frozen Routes (18 Routes + 18 Public Info Routes Default-Protected)
- **Landing (EN/SI/TA):** `/`, `/si`, `/ta`
- **Authentication (EN/SI/TA):** `/login`, `/si/login`, `/ta/login`, `/register`, `/si/register`, `/ta/register`, `/signup`, `/si/signup`, `/ta/signup`
- **Recovery (Frozen by Default):** `/forgot-password`, `/si/forgot-password`, `/ta/forgot-password`, `/reset-password`, `/si/reset-password`, `/ta/reset-password`
- **Public Informational (EN/SI/TA — 18 routes):** `/about`, `/accessibility`, `/contact`, `/faq`, `/how-it-works`, `/privacy` (+ `/si/*`, `/ta/*`) — keep untouched unless owner explicitly approves visual refinement in Task 28 without modifying shared landing components.

## 2. Frozen Files & Stylesheets
- `apps/web/src/components/landing/**` (38 files)
- `apps/web/src/components/auth/{login,register,forgot,reset,auth-stitch-frame}*`
- `apps/web/src/styles/lp.css`, `auth-access.css`, `auth-login.css`, `public-batch-2b-part1.css`, `public-batch-2b-part2.css`, `public-batch-2b-part3.css`, `public-connected-future.css`, `public-landing-layout.css`, `public-landing-motion.css`, `public-landing-visual-rescue.css`

## 3. Isolation Guarantees
1. **CSS Scoping:** All V2 tokens and dark-mode overrides stay scoped under `[data-app-shell]` / `[data-app-theme="dark"]` (applied only while `AppShell` is mounted and cleared on unmount — verified by `workspace-preferences.test.ts`).
2. **Visual Regression Gate:** Before Task 05 edits any CSS, capture baseline screenshots of `/`, `/si`, `/ta`, `/login`, `/register`, `/forgot-password` at `1440×900` and `390×844` (including with `localStorage` theme set to `"dark"`). Re-diff after Tasks 05, 08, and 29.
