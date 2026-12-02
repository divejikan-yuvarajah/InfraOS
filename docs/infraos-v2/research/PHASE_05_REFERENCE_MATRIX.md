# INFRAOS V2 — Phase 05 UI Reference Matrix (Operational Intelligence Edition Pro)

**Date:** 2026-12-03  
**Scope:** Tasks 17–23 (`Finance`, `Contractors`, `Inspections`, `Assets & Maintenance`, `DocTrace`, `Risk Intelligence`, `AI Copilot`).  
**Totals:** 30 reviewed references (7 v0/shadcn/Vercel, 15 specialist operational tools, 8 modern SaaS & accessibility standards).  
**Compliance:** Pattern extraction only. Zero proprietary code, branding, or replacement AI/backend SDKs imported.

---

## 1. v0, shadcn & Modern React UI References (7 Sources)

| # | Reference | URL | Date | Observed Pattern | Target Module | Adaptation |
|---|---|---|---|---|---|---|
| 1 | **v0 Financial Dashboard** | https://v0.app/templates/financial-dashboard-gbDkPfN7PJV | 2026-12-03 | Compact top fiscal signal bar + full-width tabular transaction register | Finance (Task 17) | Adopt signal strip + register; keep provisional PAID disclosure |
| 2 | **v0 Document Dashboard** | https://v0.app/templates/document-dashboard-XUf8Tb1whHk | 2026-12-03 | Filterable library list + status chips + right metadata inspector | DocTrace (Task 21) | Pair with existing 3-panel preview & processing states |
| 3 | **v0 AI Templates** | https://v0.app/templates/ai | 2026-12-03 | Clean thread rail + calm composer + collapsible source citations | Copilot (Task 23) | Adapt without decorative AI gradients or fake streaming |
| 4 | **v0 Dashboards & Screenshots** | https://v0.app/templates/dashboards | 2026-12-03 | High-density scannable registers + slide-over detail drawers | All 7 Modules | Reuse Phase 03/04 `SignalStrip` & `EvidenceLens` |
| 5 | **shadcn/ui Dashboard Blocks** | https://ui.shadcn.com/blocks/dashboard | 2026-12-03 | Consistent filter bar, pagination, accessible Radix drawers/dialogs | All 7 Modules | Reuse existing TanStack Table + Radix primitives |
| 6 | **Vercel Geist Design System** | https://vercel.com/geist/introduction | 2026-12-03 | Strict `tabular-nums`, monospace IDs, 1px hairline separation | Finance, Risk, Assets | Right-align all LKR amounts and risk scores |
| 7 | **Vercel Web Interface Guidelines** | https://vercel.com/design/guidelines | 2026-12-03 | Focus restoration on drawer close, honest error/empty states | All 7 Modules | Enforce WCAG 2.2 AA focus & keyboard parity |

---

## 2. Specialist Operational Software References (15 Sources)

| # | Reference | URL | Date | Observed Pattern | Target Module | Adaptation |
|---|---|---|---|---|---|---|
| 8 | **Stripe Dashboard & Transaction Register** | https://stripe.com/ | 2026-12-03 | Tabular currency alignment, state-only color badges, slide-over transaction drawer | Finance (Task 17) | Elevate `expense-register` + `payment-queue` + `finance-drawers` |
| 9 | **Stripe Financial Reports & Search** | https://docs.stripe.com/dashboard/search | 2026-12-03 | Fast reference search, reconciliation status clarity, export distinction | Finance (Task 17) | Distinguish allocated vs. approved vs. provisional PAID |
| 10 | **Attio Redesigned Record Pages** | https://attio.com/changelog/2026/redesigned-record-pages | 2026-12-03 | Persistent object identity header + modular attribute rail + chronological activity | Contractors (Task 18) | Elevate `contractor-profile-client` & `contractors-page-client` |
| 11 | **Attio Record Creation & Views** | https://attio.com/help/reference/managing-your-data/records/create-and-view-records | 2026-12-03 | Clean directory table with inline quick-preview & duplicate check | Contractors (Task 18) | Harmonize `duplicate-check-panel` & slide-over preview |
| 12 | **SafetyCulture Field Inspections** | https://help.safetyculture.com/using-safetyculture/inspections?page=3 | 2026-12-03 | Mobile card steps, 44px touch targets, photo evidence capture, exception actions | Inspections (Task 19) | Elevate `my-work-client`, `report-editor`, `evidence-panel` |
| 13 | **MaintainX Asset Passport** | https://help.getmaintainx.com/viewing-assets | 2026-12-03 | Structured digital passport: identity, condition, history, linked docs | Assets (Task 20) | Elevate `asset-passport` & `assets-dashboard` |
| 14 | **MaintainX Asset Hierarchies** | https://help.getmaintainx.com/create-and-manage-asset-hierarchies | 2026-12-03 | Clear parent-project to asset lineage and handover traceability | Assets (Task 20) | Enhance `conversions-queue` & `convert-wizard` stages |
| 15 | **MaintainX Maintenance Plans** | https://help.getmaintainx.com/create-a-maintenance-plan | 2026-12-03 | Chronological maintenance queue with priority/condition badges | Maintenance (Task 20) | Harmonize `maintenance-workspace` & `maintenance-parts` |
| 16 | **Autodesk Docs File Viewer** | https://help.autodesk.com/cloudhelp/ENU/Docs-Files/files/View_Files.html | 2026-12-03 | 3-panel CDE layout: left library, center viewer, right metadata/versions | DocTrace (Task 21) | Upgrade `document-detail` to collapsible 3-panel studio |
| 17 | **Autodesk Docs Version History** | https://help.autodesk.com/cloudhelp/ENU/Docs-Files/files/file-folder-actions/View_Version_History_Docs.html | 2026-12-03 | Explicit version badges, timestamps, uploader attribution, download audit | DocTrace (Task 21) | Surface version history cleanly in right inspector |
| 18 | **IBM OpenPages Operational Risk** | https://www.ibm.com/products/openpages/operational-risk | 2026-12-03 | Severity register, factor breakdown, explicit methodology provenance | Risk (Task 22) | Pair `risk-projects-table` with `risk-detail-drawer` & `how-calculated-popover` |
| 19 | **IBM Carbon for AI & AI Label** | https://www.carbondesignsystem.com/building-blocks/core/components/ai-label/guidelines | 2026-12-03 | Inline AI transparency badge opening explainability/source popover | DocTrace AI, Risk, Copilot | Clearly label AI interpretations vs. deterministic records |
| 20 | **Microsoft Copilot Design & HAX** | https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/ | 2026-12-03 | Calm thread layout, clear limitations, human-in-the-loop verification | Copilot (Task 23) | Refine `copilot-page-client` & `assistant-message` |
| 21 | **AI Elements Sources & Inline Citations** | https://elements.ai-sdk.dev/components/sources | 2026-12-03 | Collapsible source citation chips linking directly to authorized records | Copilot (Task 23) | Enhance `answer-sources` & `looked-at-steps` (no new SDK) |
| 22 | **Procore & Autodesk Construction** | https://www.procore.com/ | 2026-12-03 | Separation of contractor-claimed vs. inspector-verified progress | Inspections (Task 19) | Strictly preserve separated progress comparison |

---

## 3. Core SaaS, Observability & Accessibility References (8 Sources)

| # | Reference | URL | Date | Observed Pattern | Target Module | Adaptation |
|---|---|---|---|---|---|---|
| 23 | **Linear Design Refresh** | https://linear.app/now/behind-the-latest-design-refresh | 2026-12-03 | Quiet chrome, restrained contrast, keyboard-first triage | All 7 Modules | Maintain Civic Atlas quiet-light & deep-slate parity |
| 24 | **Supabase Studio** | https://supabase.com/ | 2026-12-03 | Clean settings forms, honest service-unavailable states, secret masking | AI Settings, DocTrace | Never expose API keys; clean status chips |
| 25 | **IBM Carbon Data Table** | https://carbondesignsystem.com/components/data-table/usage/ | 2026-12-03 | Compact/comfortable row density, sticky headers, right-aligned numbers | Finance, Contractors, Risk | Consistent operational table ergonomics |
| 26 | **Palantir Workshop Best Practices** | https://www.palantir.com/docs/foundry/workshop/application-design-best-practices | 2026-12-03 | Source availability banners, explicit freshness chips, linked evidence | Risk, DocTrace, Copilot | Preserve `source-availability-banner` & `freshness-chip` |
| 27 | **Grafana & Datadog** | https://grafana.com/ | 2026-12-03 | Honest empty/unavailable states, clear job-processing state badges | DocTrace Processing, AI Admin | Real backend job states only (no fake %) |
| 28 | **Notion Workspace** | https://www.notion.com/ | 2026-12-03 | Clean document metadata properties & collapsible sidebars | DocTrace (Task 21) | Clean key-value property rows in right rail |
| 29 | **GOV.UK Service Patterns** | https://design-system.service.gov.uk/patterns/ | 2026-12-03 | Plain-language approval disclosures, maker-checker clarity, error summaries | Finance, Inspections, Assets | Preserve separation of duties & validation summaries |
| 30 | **WCAG 2.2 AA & Radix UI** | https://www.w3.org/TR/WCAG22/ | 2026-12-03 | 44px mobile touch targets, focus traps, color + text semantics | All 7 Modules | Prioritize mobile Inspections & keyboard drawers |
