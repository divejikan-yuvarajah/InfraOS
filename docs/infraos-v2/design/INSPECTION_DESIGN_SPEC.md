# INFRAOS V2 — Inspections: Field Evidence Studio Specification (Task 19)

**Routes:** `/inspections`, `/inspections/my`, `/inspections/[id]`, `/inspections/[id]/report`.
- **Mobile-First Inspection Agenda (`my-work-client.tsx`, `inspections-dashboard.tsx`):** Chronological assignment cards (`≥ 44px` touch targets) with clear urgency badges (`Overdue`, `Revision`, `Due Today`, `In Progress`), project/asset context, and calendar toggle.
- **Verification Comparison (`inspection-workspace.tsx`):** Strictly separated `Reported (Claimed) %` vs. `Inspector Verified %` pills — never averaged.
- **Field Report & Evidence (`report-editor.tsx`, `evidence-panel.tsx`):** Sectioned mobile-friendly report form with upload progress, evidence thumbnails, recoverable error retry, and zero promises of offline sync or fabricated GPS/timestamps.
