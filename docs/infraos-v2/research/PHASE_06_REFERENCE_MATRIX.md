# INFRAOS V2 — Phase 06 UI Reference Matrix (Civic Governance & Public Service Edition Pro)

**Date:** 2026-12-03  
**Scope:** Tasks 24–28 (`Governance Studio`, `Trust & Operations Centre`, `Intelligence Inbox`, `Personal Workspace`, `Civic Connect`).  
**Totals:** 28 reviewed references (6 v0/shadcn/Vercel, 14 enterprise IAM/audit/service/civic platforms, 8 core SaaS & accessibility standards).

---

## 1. v0, shadcn & Modern React References (6 Sources)
| # | Reference | URL | Observed Pattern | Target Workspace |
|---|---|---|---|---|
| 1 | **v0 Dashboard & Admin Templates** | https://v0.app/templates/dashboards | Clean directory tables with slide-over detail drawers & role pills | Governance Studio (Task 24) |
| 2 | **v0 Templates Catalogue** | https://v0.app/templates | Organized tabbed settings shells & preference groups | Personal Workspace (Task 27) |
| 3 | **shadcn/ui Blocks** | https://ui.shadcn.com/blocks | Filterable data tables, command search dialogs, accessible sheets | Governance, Inbox |
| 4 | **shadcn/ui Components** | https://ui.shadcn.com/docs/components | Radix Dialog, Sheet, Tabs, Select, Switch keyboard primitives | All 5 Workspaces |
| 5 | **Vercel Geist Design System** | https://vercel.com/geist/introduction | Monospace event IDs, tabular timestamps, restrained hairline chrome | Trust & Operations (Task 25) |
| 6 | **Vercel Web Interface Guidelines** | https://vercel.com/design/guidelines | Predictable URL filters, non-destructive drawers, reduced-motion respect | All 5 Workspaces |

## 2. Enterprise Administration, Audit & Service Management (10 Sources)
| # | Reference | URL | Observed Pattern | Target Workspace |
|---|---|---|---|---|
| 7 | **WorkOS Dashboard & Members/Roles** | https://workos.com/docs/dashboard/members-and-roles | Organization-scoped user register, clear role chips, zero credential leakage | Governance Studio (Task 24) |
| 8 | **WorkOS RBAC** | https://workos.com/docs/rbac | Readable permission-category inspection drawer (read-only effective view) | Governance Studio (`Access Evidence Lens`) |
| 9 | **WorkOS Admin Portal & Team Activity** | https://workos.com/docs/dashboard/team-activity | Chronological organization activity & approval review context | Registration Review Desk |
| 10 | **GitHub Org Audit Log** | https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization | Searchable immutable event stream (`actor`, `action`, `target`, `timestamp`) | Trust & Operations (`Audit Chronicle`) |
| 11 | **Datadog Log Facets & Audit Trail** | https://docs.datadoghq.com/logs/explorer/facets/ | Faceted filtering + right-side redacted event inspector drawer | Trust & Operations (`Event Evidence Inspector`) |
| 12 | **Grafana Health & Status** | https://grafana.com/ | Honest service probe states (`Responding`, `Degraded`, `Unavailable`, `Unknown`) | Trust & Operations (`Service Health Grid`) |
| 13 | **Linear Priority Inbox & Notifications** | https://linear.app/docs/inbox | Split master-detail reading pane + read/unread triage without page reload | Intelligence Inbox (Task 26) |
| 14 | **Linear Global Search** | https://linear.app/docs/search | Entity-grouped keyboard-navigable search results with authorized snippets | Intelligence Inbox (`/search`) |
| 15 | **Jira Service Management Queues** | https://support.atlassian.com/jira-service-management-cloud/docs/what-are-queues/ | Priority-grouped staff issue triage queues separating internal notes from citizen replies | Civic Connect (`Staff Issue Resolution Desk`) |
| 16 | **IBM Carbon Data Table** | https://carbondesignsystem.com/components/data-table/usage/ | Compact/comfortable row density & accessible table semantics | Admin & Issue Registers |

## 3. Digital Government, Civic Service & Accessibility (12 Sources)
| # | Reference | URL | Observed Pattern | Target Workspace |
|---|---|---|---|---|
| 17 | **GOV.UK Design System** | https://design-system.service.gov.uk/ | Plain-language civic instructions, high-legibility typography, calm status tags | Civic Connect (Task 28) |
| 18 | **GOV.UK Check Answers Pattern** | https://design-system.service.gov.uk/patterns/check-answers/ | Pre-submission summary list with per-field `Change` links | Guided Issue Reporter |
| 19 | **GOV.UK Task List Pattern** | https://design-system.service.gov.uk/components/task-list/ | Clear step status indicators (`Completed`, `In progress`, `Not started`) | Guided Issue Reporter |
| 20 | **U.S. Web Design System (USWDS)** | https://designsystem.digital.gov/ | Accessible civic service banners, honest demo/service disclosures | Civic Connect Portal Shell |
| 21 | **FixMyStreet Citizen Reporting** | https://fixmystreet.org/how-it-works/ | Location-first issue reporting with manual fallback when GPS denied | Guided Issue Reporter |
| 22 | **FixMyStreet Tracking & Staff Flow** | https://fixmystreet.org/running/staff/ | Public-safe status lifecycle + reference confirmation + staff resolution separation | Citizen Report Tracker & Staff Desk |
| 23 | **ArcGIS Calcite Design System** | https://developers.arcgis.com/calcite-design-system/ | Public-safe map + list switcher with clean legend | Public Infrastructure Explorer |
| 24 | **MapLibre GL JS Examples** | https://maplibre.org/maplibre-gl-js/docs/examples/ | Lightweight public map rendering without internal staff layers | Public Infrastructure Explorer (`/portal/map`) |
| 25 | **Attio & Supabase Studio** | https://supabase.com/ | Calm settings categories distinguishing device vs. account preferences | Personal Workspace (Task 27) |
| 26 | **Radix UI Primitives** | https://www.radix-ui.com/ | Accessible focus traps, dialogs, tabs, and keyboard navigation | All 5 Workspaces |
| 27 | **WCAG 2.2 AA Guidelines** | https://www.w3.org/TR/WCAG22/ | ≥44px mobile touch targets, 4.5:1 text contrast, color + text semantics | All 5 Workspaces |
| 28 | **Playwright Visual Regression** | https://playwright.dev/docs/test-snapshots | Deterministic viewport & theme visual regression discipline | Verification Strategy |
