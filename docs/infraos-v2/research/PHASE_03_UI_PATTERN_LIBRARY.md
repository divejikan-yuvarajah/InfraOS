# INFRAOS V2 — Phase 03 UI Pattern Library (Intelligence Edition)

**Date:** 2026-12-02  
**Design System Base:** Phase 02 Civic Atlas Enterprise (`apps/web/src/styles/tokens.css`, Quiet-Light `#FAFBFD` sidebar, `#FFFFFF` elevated surfaces, `#F7F8FA` canvas, Deep Civic Slate `#0F172A` / `#1D4ED8` / `#0D9488` semantic accents, dark-mode parity).  
**Pattern Count:** 26 distinct reusable patterns across 8 functional categories.

---

## Category 1: Summary Metrics & Context Headers (Patterns 01–04)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P01** | **Atlas Context Bar** | Palantir Workshop, Vercel Geist | Single compact top header: scope eyebrow, role title, data-freshness pill (`asOf` / stale alert), optional perspective switcher, 1–2 high-value primary actions. | Multi-row hero banners, decorative illustrations, marketing taglines. | `AtlasContextBar` using `--surface-canvas`, `--text-primary`, `--text-muted`, `--border-subtle`, `DataFreshness` inline badge. |
| **P02** | **Hairline Signal Strip** | Vercel Geist, Stripe, Linear | Connected horizontal 4-metric bar separated by `1px` vertical hairlines, `tabular-nums`, semantic status indicator only when count > 0 and urgent, whole-cell drill-down link. | 4 disconnected heavy shadowed cards with oversized colored icon circles. | `SignalStrip` on `--surface-elevated`, `1px solid var(--border-subtle)`, `font-variant-numeric: tabular-nums`, hover `--surface-hover`. |
| **P03** | **Provisional & Honest-Null Metric Cell** | Grafana, GOV.UK | Show `—` with concise `unavailableReason` tooltip/sublabel when a backend source is withheld or down; explicit `(Provisional)` tag on stored PAID expenditure. | Rendering `0` when data is unavailable, or fabricating % deltas/trends. | Muted `--text-tertiary` dash + `12px` reason caption; semantic info/neutral pill for provisional disclosure. |
| **P04** | **Hero Assignment Strip** | Procore, Linear | For execution roles (Contractor), elevate assigned scope count and next urgent commitment directly into a focused top commitment strip rather than a generic KPI row. | Burying next deadline below 4 abstract portfolio numbers. | `CommitmentHeroStrip` with `--accent-primary-subtle` left rule (`3px`) and direct CTA link. |

---

## Category 2: Timelines, Delivery Tracks & Progress (Patterns 05–08)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P05** | **Delivery Track Bars** | Linear, DesignRush, IBM Carbon | Clean horizontal proportional bars for project/work-request status breakdown with clickable filter drill-down (`/projects?status=...`), right-aligned `tabular-nums` count and share. | 3D pie charts, rainbow palettes, unreadable donut labels. | `DeliveryTrackList`: `6px` rounded track on `--surface-subtle`, semantic fill (`--status-info`, `--status-warning`, `--status-danger`, `--status-success`). |
| **P06** | **Claimed vs. Verified Split Row** | GOV.UK, Procore | Display contractor-claimed progress and inspector-verified progress side by side on separate labeled micro-bars/chips; never average or merge them. | Merging claimed and verified into a single ambiguous percentage. | `VerificationGapRow`: dual inline pills (`Reported X%` neutral vs. `Verified Y%` accent/warning) with delta highlight when gap > 0. |
| **P07** | **Date-Grouped Field Agenda** | Procore, Mobbin | Group inspector work into clear chronological buckets (`Overdue`, `Revisions Needed`, `Due Today`, `In Progress`) with crisp date stamps and direct record links. | Unsorted flat tables that force field officers to hunt for today's site visits. | `FieldAgendaList`: sticky-feel group headers (`11px` uppercase tracked `--text-tertiary`) + `44px+` touch rows. |
| **P08** | **Compact Milestone Horizon** | Linear, Attio | Sort upcoming & overdue milestones chronologically with explicit `Overdue` (danger) vs. `Due ≤14d` (warning) badges and `projectCode · projectTitle` context. | Heavy Gantt widgets without real start/end dependency data. | `DecisionRail` chronological list using `--status-danger-bg` / `--status-warning-bg` badges. |

---

## Category 3: Operational Tables & Registers (Patterns 09–11)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P09** | **Exception-First Governance Table** | Stripe, Datadog, shadcn/ui | Full-width scannable table for pending approvals/registrations with crisp columns (Applicant/Entity, Organization/Context, Type, Action), zero horizontal scroll on desktop. | Wrapping each table row in a separate bordered card with redundant labels. | `GovernanceTable`: `--surface-elevated`, `44px` compact rows, `1px solid var(--border-subtle)` dividers, right-aligned action link. |
| **P10** | **Compact Project Register** | Linear, Vercel Geist | Dense, scannable recent-projects table (`Code`, `Project`, `Status`, `Updated`, `Open`) with monospace project codes and tabular timestamps. | Verbose multi-line cards repeating boilerplate descriptions. | `ProjectRegisterTable`: `font-mono` code badge, semantic status pill, right-aligned relative/formatted date. |
| **P11** | **Scoped Drill-Down Footer** | shadcn/ui, Stripe | Consistent panel footer or header right-action (`View all →` with total count) linking directly to the full module page (`/projects`, `/admin/registrations`, `/roadsync/work-requests`). | Paginating 500 records inside a dashboard widget. | Subtle `12px` link in `--accent-primary` with `→` affordance and accessible `aria-label`. |

---

## Category 4: Spatial & Portfolio Analysis (Patterns 12–14)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P12** | **Spatial Pulse Portfolio Card** | Esri Calcite, Palantir Workshop | Dedicated portfolio composition card for Gov Admin combining national status distribution bars with quick jump-offs to GIS Map Explorer (`/map`) and Conflict Register (`/roadsync/conflicts`). | Embedding a heavy unrequested live WebGL map tile layer inside the dashboard summary when no spatial payload is fetched on `/dashboard`. | `SpatialPulsePanel`: crisp status distribution + quick spatial route pills (`/map`, `/roadsync/conflicts`, `/finance`). |
| **P13** | **National Portfolio Signals Rail** | Palantir Workshop, Grafana | 4-column right rail pairing critical cross-agency signals (pending reviews, severe conflicts, delayed count, provisional paid spend) with scope provenance badge. | Mixing national executive figures with low-level system health logs. | `PortfolioRail` with `1px` dividers and explicit `(Provisional)` + `Stored records` badges. |
| **P14** | **Coverage & Provenance Disclosure** | Palantir Workshop, GOV.UK | Subtle inline banner when partial data sources are unavailable or withheld (e.g., finance withheld by role, RoadSync summary offline). | Silent omission or alarming full-page red error banners when only one secondary source is missing. | `PartialSourceNotice`: calm `--status-info-bg` / `--border-subtle` inline bar with plain-language explanation. |

---

## Category 5: Action Queues & Triage Desks (Patterns 15–17)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P15** | **Action-First Coordination Desk** | Linear, Attio | For Agency Officer, place the actionable triage queue (overdue milestones, pending conflict acknowledgements, draft work requests) as the dominant 7-col left anchor. | Burying the agency's action queue below passive charts. | `CoordinationQueuePanel`: left-anchored `7fr` panel with kind badges (`Overdue`, `Conflict`, `Draft`) and due dates. |
| **P16** | **Decision Rail (Urgent Right Column)** | Linear, Attio, v0 | 4-col or 5-col right rail dedicated to urgent deadlines, pending reviews, and required acknowledgements alongside the primary delivery/portfolio canvas. | Duplicating the same queue items in two adjacent panels. | `DecisionRail`: max 8 items (`QUEUE_LIMIT`), clear count badge (`queueTotal`), `View all` link. |
| **P17** | **Work Pipeline Distribution Panel** | shadcn/ui, Supabase | Compact 5-col companion panel showing work-request pipeline counts by status (`DRAFT`, `SUBMITTED`, `APPROVED`, etc.) with proportional bars. | Leaving secondary operational pipeline data as raw text bullets. | `WorkPipelinePanel` using `DeliveryTrackList` inside a `5fr` companion card. |

---

## Category 6: Record Inspection & Evidence Streams (Patterns 18–20)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P18** | **Evidence Lens (Audit & Security Feed)** | Datadog, Supabase | Compact chronological list of sensitive admin actions + failed 7-day sign-in count + live `/api/v1/health` probe badge, directly linking to `/admin/audit-logs` and `/admin/system`. | Inventing fake threat scores or synthetic SIEM alerts not backed by API data. | `EvidenceLensPanel`: health status pill (`Healthy`/`Unavailable`), 7d failed sign-in row, compact audit trail rows. |
| **P19** | **Selected-Site / Gap Inspector Rail** | Procore, Attio | On desktop (`>= 1024px`), pair Inspector's 7-col field agenda with a 5-col verification-gap & recent-decisions rail so inspectors immediately spot claimed-vs-verified discrepancies. | Forcing inspectors to scroll past 2 screens to see verification gaps. | `VerificationGapPanel` + `RecentDecisionsList` in `5fr` desktop rail. |
| **P20** | **Activity & Decision Stream** | Linear, Stripe | Compact single-line or two-line chronological rows (`Title`, `Code/Context`, `Status Pill`, `Timestamp`) with hover highlight and full-row link. | Heavy timeline vertical connectors with oversized avatars. | `CompactActivityList` with `1px solid var(--border-subtle)` row separators. |

---

## Category 7: Mobile & Field Task Flows (Patterns 21–23)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P21** | **44px Field Touch Targets** | WCAG 2.2, Procore | Ensure every interactive row, action button, and quick-filter on Inspector & Contractor views meets `>= 44px` tap height on `390px` mobile viewports. | Tiny `24px` text links clustered together on mobile. | `min-h-[44px]` interactive rows and buttons with generous tap padding (`py-3 px-4`). |
| **P22** | **2×2 Mobile Signal Grid** | Mobbin, v0 | Collapse 4-column desktop hairline signal strip into a clean 2×2 grid on `390px` mobile without horizontal overflow or truncated numbers. | 4-column squished strip or horizontal scroll carousel for KPIs. | CSS grid `grid-cols-2 lg:grid-cols-4` with internal `1px` hairline borders. |
| **P23** | **Action-First Mobile Stack Order** | Procore, Mobbin | On mobile, stack urgent queue / field agenda above secondary charts/registers so mobile users reach actionable work in the first viewport. | Forcing mobile users to scroll past summary charts to reach their tasks. | Responsive CSS order / DOM order prioritizing urgent queue on mobile for Agency, Contractor, and Inspector. |

---

## Category 8: System States, Resilience & Accessibility (Patterns 24–26)

| ID | Pattern Name | Reference Sources | Adopt | Avoid | INFRAOS Token & Component Expression |
|---|---|---|---|---|---|
| **P24** | **Stale-While-Revalidate Banner** | Grafana, Palantir | When a background refresh fails (`stale: true`), keep the last known valid data visible and show a calm inline stale indicator with timestamp. | Wiping out valid data with a full-screen crash message on transient refresh errors. | `DataFreshness` stale variant (`--status-warning-bg`, `--status-warning-text`). |
| **P25** | **Honest Empty & Forbidden States** | shadcn/ui, GOV.UK | Distinct, calm states for `loading` (layout-matched skeleton), `forbidden` (403 scope explanation), `error` (retry CTA), and `empty` (zero-record confirmation). | Generic spinners or blank white screens. | `DashboardSkeleton` (matches role layout geometry), `EmptyState`, `ErrorState` with `onRetry`. |
| **P26** | **Color + Text + Icon Semantics** | WCAG 2.2, IBM Carbon | Never rely on color alone for status/severity: every badge pairs semantic background/foreground token with clear text label (and optional crisp icon). | Color-only dots with no accessible label or text. | `StatusBadge` with `>= 4.5:1` contrast in both Light and Dark themes. |
