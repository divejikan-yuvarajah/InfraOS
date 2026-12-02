# INFRAOS V2 — Dashboard Visual Composition & 12-Alternative Exploration (Phase 03)

**Date:** 2026-12-02  
**Design Direction:** Civic Atlas Enterprise — Intelligence Edition  
**Rule of Originality:** Every role explores **two genuinely distinct layout alternatives** (12 total), selects **one finalist** combining **3+ patterns from different reference sources**, and is scored on the **100-point rubric** (`>= 85/100` required to advance).

---

## 1. 100-Point Evaluation Rubric

| Criterion | Max Points | Evaluation Standard |
|---|---:|---|
| Role Specificity & Composition Uniqueness | 20 | Layout geometry directly mirrors the role's primary operational verb; unmistakably distinct from sibling roles. |
| Visual Hierarchy & Information Density | 20 | Crisp focal anchor, scannable tabular numbers, restrained hairline separation, zero visual bloat. |
| Data Honesty & Contract Fidelity | 20 | 100% grounded in verified hook fields; honest-null fallbacks; zero fabricated trends/metrics. |
| Interaction Clarity & Operational Flow | 15 | Direct deep links, clear triage priority, single-click drill-downs to module pages. |
| Responsive & Field Ergonomics (1440 / 390) | 15 | Clean collapse to mobile, action-first stack order, 44px touch targets for field roles. |
| Accessibility & Light/Dark Parity (WCAG 2.2 AA) | 10 | Color + text semantics, >= 4.5:1 contrast, clean Quiet-Light and Dark-Slate parity. |
| **Total** | **100** | **Minimum Passing Threshold: 85 / 100** |

---

## 2. Role-by-Role Alternatives & Selected Finalists

### 2.1 Project Manager — *Delivery Tracks* (Pilot)

**Alternative A (Selected Finalist — 93/100): Asymmetric Delivery Tracks + Decision Rail**
```text
+-------------------------------------------------------------------+
| Atlas Context Bar: Scope · Project Manager · Freshness · Actions  |
+----------------+----------------+----------------+----------------+
| Milestones ≤14d| Overdue        | Pending Reviews| High Conflicts |  <- Hairline Signal Strip
+----------------+----------------+----------------+----------------+
| Delivery Tracks (8 col)                   | Decision Rail (4 col) |
| - Status proportional bars w/ counts      | - Overdue milestones  |
| - Clickable filter rows -> /projects?...  | - Due ≤14d milestones |
| - Total active portfolio summary          | - Pending reviews     |
|                                           | - Pending acks        |
+-------------------------------------------+-----------------------+
| Compact Project Register (12 col)                                 |
| Code | Project Title | Status Pill | Updated | Open ->            |
+-------------------------------------------------------------------+
```
- **Combined Patterns (4 sources):** Hairline Signal Strip (Vercel Geist), Delivery Track Bars (Linear/DesignRush), Decision Rail (Attio), Compact Project Register (Stripe/Linear).
- **Alternative B (Rejected — 78/100): Kanban Status Columns + Bottom Feed** — Splitting projects into horizontal status columns wastes vertical space when `recentProjects` only returns recent items (not full kanban buckets) and breaks on 390px mobile.
- **Critique & Score (93/100):** Role Specificity `19/20`, Hierarchy `19/20`, Data Honesty `20/20`, Interaction `14/15`, Responsive `12/15`, Accessibility `9/10`.

---

### 2.2 Super Admin — *Governance Console*

**Alternative A (Selected Finalist — 92/100): Exception-First Governance Table + Evidence Lens**
```text
+-------------------------------------------------------------------+
| Atlas Context Bar: Platform · Super Admin · Freshness · Actions   |
+----------------+----------------+----------------+----------------+
| Pending Regs   | Agencies       | Staff Accounts | System Health  |  <- Compact Signal Strip
+----------------+----------------+----------------+----------------+
| Primary Anchor: Pending Registrations & Approvals Table (12 col)  |
| Applicant | Organization | Request Type | Action ->               |
+-----------------------------------------+-------------------------+
| Platform & Security Posture (7 col)     | Evidence Lens (5 col)   |
| - Live /api/v1/health status badge      | - Recent sensitive      |
| - Failed sign-ins (7d) tabular metric   |   admin actions stream  |
| - Direct links -> /admin/system & audit | - Action · Resource · T |
+-----------------------------------------+-------------------------+
```
- **Combined Patterns (4 sources):** Exception-First Governance Table (Stripe/shadcn), Evidence Lens (Datadog/Supabase), Honest-Null Health Probe (Grafana), Compact Signal Strip (Vercel Geist).
- **Alternative B (Rejected — 76/100): Split 6/6 Admin Cards** — Equal-weight 2×2 cards bury pending account approvals alongside static counts and make Super Admin look identical to PM.
- **Critique & Score (92/100):** Role Specificity `19/20`, Hierarchy `18/20`, Data Honesty `20/20`, Interaction `14/15`, Responsive `12/15`, Accessibility `9/10`.

---

### 2.3 Gov Admin — *National Portfolio Atlas*

**Alternative A (Selected Finalist — 91/100): Spatial Pulse Atlas + Executive Portfolio Signals Rail**
```text
+-------------------------------------------------------------------+
| Atlas Context Bar: National · Gov Admin · Freshness · Stored Recs |
+-------------------------------------------+-----------------------+
| National Portfolio Atlas & Status (8 col) | Portfolio Signals (4) |
| - National status distribution bars       | - Pending Approvals   |
| - Quick Spatial Jump-Offs:                | - Critical Conflicts  |
|   [GIS Map Explorer] [Conflict Register]  | - Delayed Projects    |
|   [Finance Overview]                      | - Paid (Provisional)  |
| - Scope & provisional provenance note     |   w/ withheld notice  |
+-------------------------------------------+-----------------------+
| Executive Attention Queue (7 col)         | Recent National (5)   |
| - Pending reviews + severe conflicts      | - Recent national     |
| - Explicit latest-only / partial note     |   project updates     |
+-------------------------------------------+-----------------------+
```
- **Combined Patterns (4 sources):** Spatial Pulse Portfolio Card (Esri Calcite), National Portfolio Signals Rail (Palantir Workshop), Provisional Disclosure (GOV.UK), Executive Queue (Stripe).
- **Alternative B (Rejected — 79/100): Top 4 KPI Row + Stacked Lists** — Repeats the exact PM top-strip geometry and fails to give Gov Admin an executive national-portfolio identity.
- **Critique & Score (91/100):** Role Specificity `18/20`, Hierarchy `18/20`, Data Honesty `20/20`, Interaction `14/15`, Responsive `12/15`, Accessibility `9/10`.

---

### 2.4 Agency Officer — *Coordination Desk*

**Alternative A (Selected Finalist — 92/100): Action-First Coordination Desk + Work Pipeline**
```text
+-------------------------------------------------------------------+
| Atlas Context Bar: Agency Scope · Coordination Desk · Freshness   |
+-----------------------------------------+-------------------------+
| Primary Anchor: Coordination Desk (7)   | Work Pipeline (5 col)   |
| - Overdue milestones                    | - Work requests by      |
| - Conflicts awaiting my agency ack      |   status (bars + count) |
| - Draft work requests needing action    | - Quick action links    |
+-----------------------------------------+-------------------------+
| Compact Agency Signal Strip (4 hairline metrics: Ack, Coord, WR,  |
| Milestones Due ≤14d)                                              |
+-------------------------------------------------------------------+
| Recent Agency Work Requests Register (12 col)                     |
| Ref No | Project | Status Pill | Updated | Open ->                |
+-------------------------------------------------------------------+
```
- **Combined Patterns (4 sources):** Action-First Coordination Desk (Linear), Work Pipeline Distribution (shadcn/Supabase), Compact Signal Strip (Vercel Geist), Scoped Register (Attio).
- **Alternative B (Rejected — 77/100): KPI-First + Equal Two-Column Split** — Pushes the agency officer's urgent conflict acknowledgements below summary counts and mirrors PM/Gov Admin.
- **Critique & Score (92/100):** Role Specificity `19/20`, Hierarchy `18/20`, Data Honesty `20/20`, Interaction `14/15`, Responsive `12/15`, Accessibility `9/10`.

---

### 2.5 Contractor — *Execution Board*

**Alternative A (Selected Finalist — 91/100): Commitment Hero Strip + Execution Board**
```text
+-------------------------------------------------------------------+
| Atlas Context Bar: Assigned Scope · Contractor · Freshness        |
+-------------------------------------------------------------------+
| Commitment Hero Strip (12 col, accent left rule)                  |
| Assigned Projects: N  |  Next Urgent Milestone: Title + Due Date  |
| Reported 100% Open: M |  [Open Assigned Projects ->]              |
+-----------------------------------------+-------------------------+
| Upcoming & Overdue Commitments (7 col)  | Assigned Status (5 col) |
| - Chronological milestone queue         | - Assigned project      |
| - Explicit notice: no submissions API   |   status bars           |
|   (honest disclosure)                   | - Compact Due/Overdue   |
+-----------------------------------------+-------------------------+
| Recent Assigned Projects (12 col)                                 |
+-------------------------------------------------------------------+
```
- **Combined Patterns (4 sources):** Commitment Hero Strip (Procore), Chronological Milestone Horizon (Linear), Honest Missing-Source Disclosure (GOV.UK/Grafana), Mobile-Ready Touch Rows (WCAG 2.2).
- **Alternative B (Rejected — 75/100): Standard 4-KPI + Queue Template** — Indistinguishable from PM; fails to highlight the contractor's immediate next assigned milestone.
- **Critique & Score (91/100):** Role Specificity `18/20`, Hierarchy `18/20`, Data Honesty `20/20`, Interaction `14/15`, Responsive `12/15`, Accessibility `9/10`.

---

### 2.6 Inspector — *Field Brief*

**Alternative A (Selected Finalist — 94/100): Agenda-First Field Brief + Verification Gap Rail**
```text
+-------------------------------------------------------------------+
| Atlas Context Bar: Assigned Field · Inspector · Freshness         |
+-----------------------------------------+-------------------------+
| Primary Anchor: Field Agenda (7 col)    | Verification Gaps (5)   |
| - Grouped buckets (44px touch rows):    | - Claimed % vs Verified |
|   [Overdue] [Revisions] [Today] [Active]|   % shown separately    |
| - Large mobile-friendly Open CTA        | - Never merged          |
|                                         +-------------------------+
|                                         | Recent Decisions (5)    |
+-----------------------------------------+-------------------------+
| Compact Field Pulse Strip (Today · In Progress · Revisions · Rev) |
+-------------------------------------------------------------------+
```
- **Combined Patterns (4 sources):** Date-Grouped Field Agenda + 44px Touch Targets (Procore/WCAG 2.2), Claimed vs. Verified Split Row (GOV.UK), Selected-Site/Gap Rail (Attio), Action-First Mobile Stack (Mobbin).
- **Alternative B (Rejected — 74/100): Desktop Analytics Table** — Poor field usability on 390px screens; buries today's site visits beneath summary cards.
- **Critique & Score (94/100):** Role Specificity `20/20`, Hierarchy `19/20`, Data Honesty `20/20`, Interaction `14/15`, Responsive `12/15`, Accessibility `9/10`.

---

## 3. Cross-Role Composition Matrix (Proof of Distinctness)

| Role | Codename | Top Focal Element | Primary Anchor Geometry | Secondary Companion | Mobile `390px` First-Viewport Priority | Rubric Score |
|---|---|---|---|---|---|---:|
| **Project Manager** | *Delivery Tracks* | 4-Cell Hairline Signal Strip | `8/4` Delivery Track Bars + Decision Rail | 12-col Compact Project Register | Signal 2×2 -> Delivery Tracks -> Decision Rail | **93 / 100** |
| **Super Admin** | *Governance Console* | 4-Cell Compact Signal Strip | 12-col Pending Registrations Table | `7/5` Security Posture + Evidence Lens | Signal 2×2 -> Pending Approvals -> Security | **92 / 100** |
| **Gov Admin** | *National Portfolio Atlas* | `8/4` National Atlas + Signals Rail | 8-col Status & Spatial Pulse | `7/5` Executive Queue + Recent National | Portfolio Signals -> Executive Queue -> Atlas | **91 / 100** |
| **Agency Officer** | *Coordination Desk* | `7/5` Coordination Desk + Pipeline | 7-col Agency Triage Queue | Compact Signal Strip + Work Request Table | Coordination Desk -> Pipeline -> Signal 2×2 | **92 / 100** |
| **Contractor** | *Execution Board* | Commitment Hero Strip | `7/5` Milestone Commitments + Status | 12-col Recent Assigned Projects | Hero Commitment -> Milestone Queue -> Status | **91 / 100** |
| **Inspector** | *Field Brief* | `7/5` Field Agenda + Verification Rail | 7-col Grouped Inspection Agenda (44px) | 5-col Claimed vs. Verified + Decisions | Field Agenda (Today/Overdue) -> Gaps -> Pulse | **94 / 100** |
