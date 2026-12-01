# INFRAOS V2 — Six Role Dashboard Blueprint

> **Phase:** 01 | **Date:** 2026-12-02 | **Layout:** Canonical 12-column grid (`8/4` desktop split: primary operational workspace left, action queue + activity right; mobile stacks action-queue first). Reuses `components/dashboard/*`.

## Universal Dashboard Anatomy
1. **Compact Header:** Role title, agency/national scope chip, honest `DataFreshness` timestamp (no fake "live" dot), 1 primary CTA.
2. **KPI Strip (3–5 Real KPIs):** `KpiRow` with `tabular-nums`, explicit unit, and click-through to exact scoped list (or non-interactive if no drill-down exists). Missing/unavailable metrics render honest `"Unavailable"`, never `0`.
3. **8-Col Primary Workspace (`MainPanel`):** Role's primary decision table, chart (`ChartCard` with accessible data table), or map preview.
4. **4-Col Action Rail (`ActionQueue` + `ActivityFeed`):** Prioritized pending items requiring this role's decision today.

## Role-Specific Specifications
| Role | Route | Core Decision Question | 3–5 Real KPIs | Primary 8-Col Panel | 4-Col Action Queue |
|---|---|---|---|---|---|
| **Super Admin** | `/dashboard/super-admin` | Is the platform safe and operational? | Pending registrations, active agencies, active staff, real system/job health | Governance & agency activity summary | Registration approvals, security alerts, failed AI/risk jobs |
| **Gov Admin** | `/dashboard/gov-admin` | Where should national intervention go? | Active projects, verified progress, critical clashes, national LKR spend | Portfolio status breakdown + national map preview | Escalated conflicts, pending project/payment approvals, high-risk exceptions |
| **Agency Officer** | `/dashboard/agency` | What must our agency coordinate today? | Agency projects, open work requests, active conflicts, pending approvals | Corridor conflicts & work schedule | Incoming coordination requests, permit reviews, inspection decisions |
| **Project Manager** *(Reference Archetype)* | `/dashboard/project-manager` | What threatens my delivery? | Overdue milestones, active projects, open conflicts, verified progress | Project delivery table & milestone timeline | Due deliverables, pending inspections, conflict resolutions |
| **Contractor** | `/dashboard/contractor` | What work and evidence are due? | Assigned projects, open deliverables, upcoming milestones, payment status | Assigned projects & deliverable schedule | Evidence submissions & revision/correction requests |
| **Inspector** | `/dashboard/inspector` | Which sites require verification? | Assigned inspections, due today/week, draft reports, verified count | Mobile-first inspection schedule list/map | Field visits due, evidence uploads, reviewer feedback |
