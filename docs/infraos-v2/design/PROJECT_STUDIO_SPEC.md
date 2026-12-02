# INFRAOS V2 — Project Studio Specification (Task 13)

**Routes Covered:** `/projects/[id]`, `/projects/[id]/overview`, `/activity`, `/milestones`, `/timeline`, `/progress`, `/finance`, `/inspections`, `/risk`, `/review`.

1. **Persistent Project Context Bar (`project-record-tabs.tsx` + `record-ui.tsx`):**
   - Sticky top studio bar showing monospace `projectCode`, title, `StatusBadge`, responsible agency, last updated, authorized primary actions (`Edit`, `Review`, `InfraMap`), and role-gated `ProjectRecordTabs` (`overview`, `milestones`, `progress`, `timeline`, `activity`, `inspections`, `finance`, `risk`).
2. **Project Overview (`/projects/[id]/overview`):**
   - Asymmetric `8/4` workspace: Left 8 cols = **Delivery Tracks** (strictly separated physical vs. financial & claimed vs. verified progress) + key milestones; Right 4 cols = Project Metadata Inspector + Spatial/Related links.
3. **Milestone & Schedule Timeline (`/milestones`, `/timeline`):**
   - Planned vs. actual milestone rows with distinct baseline vs. actual completion markers, vertical `Today` marker on timeline, conditional dependency cues only when real dependency records exist, and existing milestone create/update dialogs.
4. **Harmonized Child Pages (`/progress`, `/activity`, `/finance`, `/inspections`, `/risk`, `/review`):**
   - Consistent Civic Atlas `PanelShell` and `ProjectContextBar` framing while keeping each child module's operational purpose intact and leaving global Finance/Risk/Inspection modules untouched for later phases.
