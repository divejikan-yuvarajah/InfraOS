# INFRAOS V2 — Phase 06 UI Pattern Library (Civic Governance & Public Service Edition Pro)

**Date:** 2026-12-03  
**Pattern Count:** 32 reusable patterns covering all 15 signature Phase 06 components (§7).

## 1. Governance Studio (P01–P07)
- **P01 Organization Directory:** Full-width agency register (`Code`, `Agency`, `Type`, `Status`, `Actions`) with zero fabricated stats.
- **P02 Staff Register:** WorkOS-style user directory (`Name`, `Email`, `Role`, `Agency`, `Status`, `Inspect`) never exposing credentials or tokens.
- **P03 Access Evidence Lens:** Slide-over permission inspector showing assigned role, agency scope, permission categories, and role-hierarchy boundaries without inventing configurable permissions.
- **P04 Registration Review Desk:** Evidence-first pending applicant approval queue (applicant, organization, requested role, approve/reject with audit note).
- **P05 Privilege-Escalation Guard Banner:** Explicit inline reminder of role-grant hierarchy and active-agency invariants.
- **P06 Governance Policy Ledger:** Clean chronological decision and governance summary view.
- **P07 Role Matrix Readability:** Grouped permission chips by domain (`Projects`, `RoadSync`, `Finance`, `Admin`) for scannability.

## 2. Trust & Operations Centre (P08–P13)
- **P08 Audit Chronicle:** Immutable chronological event table (`Timestamp`, `Actor`, `Action`, `Resource`, `Outcome`, `Inspect`) with faceted filters.
- **P09 Event Evidence Inspector:** Slide-over drawer showing structured event metadata with strict redaction of secrets/tokens and before/after diffs only when recorded.
- **P10 Security Investigation Queue:** Honest alert triage distinguishing recorded security events from confirmed incidents (zero fabricated threat scores).
- **P11 Service Health Grid:** Probe-based status cards (`Responding`, `Degraded`, `Unavailable`, `Unknown`, `Last Checked`) — never fabricating uptime % or latency history.
- **P12 Immutability Disclosure:** Clear badge stating audit logs are append-only and non-editable.
- **P13 Redaction Indicator:** Explicit placeholder (`[REDACTED]`) for stripped sensitive fields.

## 3. Intelligence Inbox (P14–P19)
- **P14 Operational Intelligence Inbox:** Linear-inspired master-detail notification list + **Contextual Reading Pane** supporting real read/unread states and record deep links.
- **P15 Priority & Unread Filter Bar:** Clean filter tabs (`All`, `Unread`) without inventing unsupported snooze/bulk controls.
- **P16 Alert-to-Record Deep Linking:** Direct navigation from alerts to authorized project/conflict/inspection/finance records.
- **P17 Entity-Grouped Global Search:** Scoped search results grouped by entity type with keyboard navigation and zero unauthorized leakage.
- **P18 Report Workspace:** Clean analytical report header with explicit date range, agency scope, freshness, and partial-coverage disclosure.
- **P19 Export Honesty:** Expose only actually supported export actions (no fake PDF/Excel buttons).

## 4. Personal Workspace (P20–P24)
- **P20 Calm Profile Identity Card:** Clean account overview (`Name`, `Email`, `Role`, `Agency`) without exposing internal tokens.
- **P21 Categorized Settings Shell:** Organized sections (`Account`, `Appearance`, `Language`, `Accessibility`, `AI Settings`) preserving existing routes.
- **P22 Device vs. Account Preference Disclosure:** Explicitly distinguishes local browser preferences (theme, density, sidebar) from server-persisted account data.
- **P23 Multilingual & Theme Switcher:** Accessible Light/Dark/System and `EN`/`සිංහල`/`தமிழ்` controls.
- **P24 Consequential Action Confirmation:** Preserves server validation and confirmation dialogs.

## 5. Civic Connect — Public Service & Issue Resolution (P25–P32)
- **P25 Plain-Language Citizen Hub:** Three-action public portal (`Explore Projects`, `Report an Issue`, `Track a Report`) with clear academic/demo platform disclosure.
- **P26 Public Infrastructure Explorer:** Public-safe MapLibre map + accessible project list fallback without exposing internal staff layers or private agency data.
- **P27 Guided Issue Reporter:** FixMyStreet + GOV.UK step flow (Problem -> Location with manual fallback -> Details/Evidence -> Check Answers -> Confirmation Reference).
- **P28 Check-Answers Summary List:** Pre-submission review with per-section `Change` links and honest non-emergency disclaimer.
- **P29 Citizen Report Tracker:** Anti-enumeration reference lookup displaying public-safe status lifecycle and public updates only (zero private staff notes or reporter PII).
- **P30 Staff Issue Resolution Desk:** Jira-style triage queue (`Incoming`, `In Review`, `In Progress`, `Resolved`) with strict visual separation between **Internal Staff Notes** and **Citizen-Visible Updates**.
- **P31 Mobile-First Civic Touch Targets:** ≥44–48px buttons and inputs across `390px` and `320px` viewports.
- **P32 Low-Bandwidth & Multilingual Clarity:** Crisp Sinhala/Tamil typography, zero heavy decorative hero imagery blocking citizen forms.
