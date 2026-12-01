# INFRAOS V2 — Protected-Page & Functional Regression Test Plan

> **Phase:** 01 (Tasks 04.3–04.4) | **Date:** 2026-12-02

## 1. Protected-Page Visual Regression Protocol
- **Targets:** `/`, `/si`, `/ta`, `/login`, `/si/login`, `/ta/login`, `/register`, `/si/register`, `/ta/register`, `/signup`, `/forgot-password`, `/reset-password`.
- **Environment Lock:** Identical OS, browser build, loaded fonts (`Public Sans`, `Noto Sans Sinhala`, `Noto Sans Tamil`), reduced-motion enabled (`prefers-reduced-motion: reduce`), fixed viewport (`1440×900` and `390×844`).
- **Dark-Theme Isolation Test:** Seed `localStorage["infraos.workspace.theme"] = "dark"`, navigate to `/` and `/login`, assert `document.documentElement.getAttribute("data-app-theme") === null` and visual diff `<= 0.1%`.
- **Blocking Rule:** Any unintended diff on protected routes blocks merge; baselines may NEVER be regenerated to hide a regression.

## 2. Functional Regression Checklist (19 Critical Flows)
1. Auth login, refresh rotation, logout family revocation, and `credentialEpoch` invalidation.
2. Role-based route access & direct-URL denial (`CONTRACTOR` -> `/admin/users` shows access denial + zero data).
3. Agency resource isolation across projects, payments, inspections, documents, and search.
4. Project create, edit, lifecycle transitions (`DRAFT -> SUBMITTED -> APPROVED -> ACTIVE -> HOLD/COMPLETE`), and `__v` concurrency conflict.
5. Project review queue approval/rejection.
6. Milestone creation, update, progress %, and dependency validation.
7. RoadSync conflict detection, deterministic priority ordering, and `PartialScanBanner` visibility.
8. RoadSync coordination thread, negotiation, and formal approval gates.
9. InfraMap layer toggles, agency overlay scoping, and feature inspector selection.
10. Finance budget revisions, expenses, payment maker-checker approvals, exact LKR minor-unit display, and CSV export.
11. Field inspection checklist, photo upload (`camera=(self)`), GPS (`geolocation=(self)`), submission, and reviewer decision.
12. Asset creation, passport view, and project-to-asset conversion approval.
13. DocTrace upload, versioning, preview, RAG search, and permission denial.
14. Copilot contextual citations, provider-unavailable fail-closed fallback, and no auto-submit.
15. Notifications unread count, mark-read isolation, and Socket.IO user room isolation.
16. Global search length bounds and agency scoping.
17. Citizen portal issue submission, validation error summary, review step, and tracking code lookup.
18. Localization switching (`EN`/`SI`/`TA`) without clipping or broken layouts.
19. Theme (`light`/`dark`/`system`), density, and reduced-motion persistence across reloads.
