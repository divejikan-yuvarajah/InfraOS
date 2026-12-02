# INFRAOS V2 — RoadSync Coordination Hub Specification (Task 14)

**Routes Covered:** `/roadsync`, `/roadsync/dashboard/brief`, `/roadsync/work-requests`, `/roadsync/work-requests/new`, `/roadsync/work-requests/[id]`, `/roadsync/coordination`, `/roadsync/coordination/[id]`, `/roadsync/approvals`, `/roadsync/history`.

1. **RoadSync Operational Overview (`/roadsync`):**
   - Replace legacy dark `mission-control-roadsync-dashboard.css` chrome with Civic Atlas Enterprise tokens (`--background`, `--surface`, `--border`, `--text`).
   - Top `AtlasContextBar` with range filter (`7d`/`30d`/`90d`/`12m`/`custom`), refresh, CSV export (`dashboardCsvPath`), and preserved `PartialScanBanner` Coverage Indicator.
   - Compact `SignalStrip` (authorized overview KPIs only — never fabricate avoided conflicts or cost savings) -> `7/5` Priority Coordination Queue + Spatial Conflict Summary -> Work Request Pipeline & Agency Scorecards.
2. **Work Request Registry (`/roadsync/work-requests`):**
   - Full-width `OperationalRegister` / `DataTable`: monospace `referenceNo`, category, responsible agency, linked project, planned dates, priority, conflict/coordination badges, and conditional map jump only when valid geometry exists.
3. **Work Request Creation Wizard (`/roadsync/work-requests/new`):**
   - Clean grouped sections (`Identity`, `Infrastructure Work`, `Responsible Agency`, `Location & Geometry`, `Planned Schedule`, `Supporting Details`) with coherent MapLibre geometry picker, preserving all geometry validation and detection rules.
4. **Coordination, Approvals & History (`/roadsync/coordination*`, `/approvals`, `/history`):**
   - Action-first coordination desk highlighting affected agencies, acknowledgement SLAs, negotiation stances, next authorized action, and immutable audit trail.
