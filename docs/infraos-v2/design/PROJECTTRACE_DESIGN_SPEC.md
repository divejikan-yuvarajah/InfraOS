# INFRAOS V2 — ProjectTrace Portfolio Explorer Specification (Task 12)

**Routes Covered:** `/projects`, `/projects/new`, `/projects/reviews`, `/projects/[id]/edit`.

1. **Portfolio Registry (`/projects`):**
   - `AtlasContextBar` with authorized role-hinted actions (`New Project`, `Review Queue`, `InfraMap`).
   - Horizontal URL-synced filter bar (`q`, `status`, `type`, `sort`, `limit`, density toggle `comfortable`/`compact`, clear filters) preserving `serializeProjectListParams`.
   - Full-width operational `DataTable`: monospace `projectCode`, title + agency subtitle, semantic `StatusBadge`, separate physical/financial progress indicators where returned, planned end date (tabular UTC/Colombo), Quick-View trigger & Open link.
2. **Evidence Lens Quick-View Drawer:**
   - Radix/accessible slide-over right panel (`420px`, full-width sheet on `390px` mobile) inspecting the selected `ProjectSummary` row without extra unauthorized fetches or losing pagination/filter state.
   - Displays identity, status, agency, progress, dates, and direct deep links (`/projects/[id]/overview`, `/milestones`, `/timeline`, `/edit`).
3. **Create & Edit Forms (`/projects/new`, `/projects/[id]/edit`):**
   - Sectioned enterprise form layout (`Identity`, `Organizations`, `Infrastructure`, `Location & Geometry`, `Schedule`, `Finance`) with top validation summary, clear required indicators, duplicate-submit lock, and zero fake autosave.
4. **Review Workspace (`/projects/reviews`):**
   - Evidence-first review register preserving existing maker-checker permissions and server-enforced approval transitions.
