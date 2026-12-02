# INFRAOS V2 — Phase 05 Feature Preservation & Out-of-Scope Guardrails

**Date:** 2026-12-03

1. **Protected Public & Auth Pages (Zero Modifications):** `/`, `/login`, `/register`, `/signup`, `/forgot-password`, `/reset-password`, and all `/si/*` and `/ta/*` localized equivalents remain completely untouched.
2. **Completed Phases Preserved:** Phase 02 `tokens.css` & Quiet-Light `AppShell`, all 6 Phase 03 role dashboards, and all 5 Phase 04/04B spatial workspaces (`ProjectTrace`, `Project Studio`, `RoadSync Hub`, 3-pane `Conflict Intelligence Lab`, `InfraMap Studio`) remain intact.
3. **Reserved for Phase 06 (Do Not Redesign in Phase 05):** Global Administration (`/admin/*`), Governance, Citizen Portal (`/portal/*`), and unrelated global settings.
4. **Zero New Dependencies:** Reuse existing Next.js, React, TanStack Query/Table, Recharts, Radix UI, Lucide icons, and `tokens.css`.
5. **Security & Maker-Checker Preservation:** Financial approvals, inspection verifications, asset conversions, document downloads, and AI context retrieval strictly preserve server-side authorization and optimistic concurrency.
