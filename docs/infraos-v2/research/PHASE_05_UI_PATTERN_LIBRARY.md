# INFRAOS V2 — Phase 05 UI Pattern Library (Operational Intelligence Edition Pro)

**Date:** 2026-12-03  
**Pattern Count:** 38 reusable patterns across all 7 supporting modules + 17 signature INFRAOS patterns (§7).

---

## 1. Finance — Fiscal Command (P01–P06)
- **P01 Fiscal Signal Strip:** Connected 4-cell hairline strip (`Allocated`, `Approved Expenses`, `Pending Payments`, `Paid — Provisional`) with `tabular-nums` LKR alignment and explicit provisional tag.
- **P02 Transaction Register:** Full-width operational table (`Ref`, `Project`, `Category`, `Amount (LKR)`, `Status`, `Date`, `Inspect`) with right-aligned currency and server pagination.
- **P03 Financial Approval Desk:** Contextual right drawer (`finance-drawers.tsx`) pairing transaction metadata, supporting evidence links, approval history, and role-gated maker-checker actions.
- **P04 Provisional Expenditure Disclosure:** Persistent plain-language badge clarifying stored `PAID` records vs. bank-settled expenditure.
- **P05 Optimistic-Concurrency Version Guard:** Inline stale-record warning when concurrent approval edits occur.
- **P06 Spend Quadrant Summary:** Clean tokenized visual comparison preserving existing `spend-quadrant.tsx` data contract.

## 2. Contractors — Partner Intelligence (P07–P11)
- **P07 Contractor Directory Register:** Full-width Attio-style table (`Reg No`, `Contractor`, `Category`, `Verification`, `Assigned Projects`, `Inspect`).
- **P08 Contractor Identity Bar:** Persistent profile header (`contractor-profile-client.tsx`) with verification badge, registration code, contact quick-links, and authorized edit action.
- **P09 Partner Evidence Lens:** Slide-over preview from `/contractors` displaying authorized identity, status, and assigned project links without losing directory filters.
- **P10 Recorded Performance Split:** Strictly separates recorded delivery/inspection metrics from unsupported star/reputation ratings.
- **P11 Duplicate-Check Form Rail:** Clean sectioned create/edit form preserving `duplicate-check-panel.tsx` and server validation.

## 3. Inspections — Field Evidence Studio (P12–P17)
- **P12 Inspection Agenda:** Chronological mobile-first assignment queue (`my-work-client.tsx`) with `≥ 44px` touch cards and urgency badges (`Overdue`, `Revision`, `Due Today`).
- **P13 Verification Comparison:** Side-by-side `Reported (Claimed) %` vs. `Inspector Verified %` pills — never averaged or merged.
- **P14 Field Evidence Gallery:** Clean thumbnail grid (`evidence-panel.tsx`) with upload progress, authorized download, and zero fabricated timestamps/GPS.
- **P15 Sectioned Mobile Report Editor:** Progressive step-like form sections (`report-editor.tsx`) with large touch targets and recoverable network-error retry.
- **P16 Inspection Calendar Toggle:** Preserves `inspection-calendar.tsx` with clean Civic Atlas hairline styling.
- **P17 Evidence Privacy & Access Guard:** Respects server-signed evidence URLs and role scopes.

## 4. Assets & Maintenance — Lifecycle Atlas (P18–P22)
- **P18 Asset Registry Table:** Full-width operational register (`Asset Code`, `Name`, `Category`, `Agency`, `Condition`, `Lifecycle`, `Inspect`).
- **P19 Asset Passport:** Structured digital passport (`asset-passport.tsx`) organizing identity, classification, ownership, geographic link (`/inframap`), project handover lineage, and condition.
- **P20 Asset Lifecycle Timeline:** Chronological event stream built strictly from recorded handover, inspection, assessment, and maintenance events.
- **P21 Project-to-Asset Conversion Desk:** Clear staged eligibility & approval workflow (`conversions-queue.tsx`, `convert-wizard.tsx`).
- **P22 Maintenance Queue:** Priority & condition-sorted maintenance register (`maintenance-workspace.tsx`) without fabricated failure predictions.

## 5. DocTrace — Document Intelligence Studio (P23–P28)
- **P23 Document Explorer:** Filterable library register (`doctrace-dashboard.tsx`) with category, project link, version pill, processing state, and authorized actions.
- **P24 3-Panel Document Studio:** Desktop `document-detail.tsx` layout: Left related/version list · Center preview/fallback · Right **Document Evidence Inspector** (metadata, versions, AI extractions).
- **P25 Processing State Tracker:** Honest backend job state chips (`Uploading`, `Uploaded`, `Queued`, `Processing`, `Extracted`, `Indexed`, `Failed`, `Unavailable`) — zero fake percentages.
- **P26 Version History Rail:** Explicit version identifiers, timestamps, uploader attribution, and authorized download links.
- **P27 AI Extraction Trust Boundary:** Clearly separates raw document text from AI-extracted fields via Carbon-style AI transparency badge; treats document text as untrusted data.
- **P28 Honest Preview Fallback:** Plain-language download/open card for file types without inline browser preview.

## 6. Risk Intelligence — Risk Observatory (P29–P33)
- **P29 Risk Observatory Register:** Full-width `risk-projects-table.tsx` with deterministic severity bands, factor chips, freshness, and sufficiency badges.
- **P30 Risk Evidence Lens:** Slide-over `risk-detail-drawer.tsx` showing score, factor breakdown, source records, timestamp, and `how-calculated-popover.tsx`.
- **P31 Source Availability & Sufficiency Disclosure:** Preserves `source-availability-banner.tsx`, `basis-chip.tsx`, `freshness-chip.tsx`, and `sufficiency-chip.tsx`.
- **P32 Deterministic vs. Narrative Separation:** Visually separates calculated risk scores from AI narrative panels (`narrative-panel.tsx`) and confirmed incidents.
- **P33 Methodology Reference Sheet:** Harmonized `/risk/methodology` documentation page.

## 7. AI Copilot — Atlas Intelligence Assistant (P34–P38)
- **P34 Calm Enterprise Thread Workspace:** Left thread history + Center conversation stream + Right **Citation Inspector** (`copilot-page-client.tsx`) — zero decorative AI gradients or mascots.
- **P35 AI Context Bar:** Compact context selector (`context-chip.tsx`) displaying authorized active record scope (project, conflict, document, asset).
- **P36 Grounded Citation Inspector:** Collapsible `answer-sources.tsx` & `looked-at-steps.tsx` linking directly to authorized INFRAOS records, with honest "No grounded sources" disclosure when empty.
- **P37 Honest Service & Limit States:** Preserves `limit-banner.tsx` and `unavailable-state.tsx` without faking streaming or tool calls.
- **P38 Transparent AI Settings & About:** Harmonized `/ai/about` and `/settings/ai` with strict secret masking and clear capability/limitation disclosures.
