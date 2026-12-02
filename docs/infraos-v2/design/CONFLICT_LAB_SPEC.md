# INFRAOS V2 — RoadSync Conflict Intelligence Lab Specification (Task 15)

**Routes Covered:** `/roadsync/conflicts`, `/roadsync/conflicts/[id]`, `/roadsync/conflicts/[id]/advisor`, `/roadsync/conflicts/[id]/lab`, `/roadsync/conflicts/[id]/coordination/new`.

1. **Conflict Explorer (`/roadsync/conflicts`):**
   - Enterprise investigation register showing monospace `conflictNo`, severity band (`BandPill`), affected infrastructure & agencies, spatial/temporal evidence tags, resolution status, and prominent `PartialScanBanner` whenever candidate scan coverage is partial.
2. **3-Pane Conflict Investigation Workspace (`/roadsync/conflicts/[id]`):**
   - **Left Panel — Conflict Evidence Stack:** Affected work requests, related projects/assets, responsible agencies, severity DNA (`ScoreRing`, `SeverityDNA`), and spatial/temporal factor sentences.
   - **Center — Spatial Investigation Canvas:** `ConflictMap` (MapLibre) with infrastructure geometries, highlighted overlap evidence, related-feature toggle, and compact legend.
   - **Right Panel — Resolution Desk:** Current lifecycle status, agency acknowledgement segments (`AckSegments`), SLA chip, optimistic-concurrency (`version`) actions (Acknowledge, Dismiss, Reopen, Set Lead, Watch), and coordination room entry.
   - **Bottom Panel — Schedule Overlap Ribbon:** `ScheduleOverlapChart` displaying parallel planned date tracks and supported temporal overlap window.
   - **Responsive Collapse:** Collapsible side drawers on tablet (`768px`) and tabbed vertical stack on mobile (`390px`).
3. **Scenario Comparison Laboratory (`/roadsync/conflicts/[id]/lab`):**
   - Left **Lever Composer Rail** (`shift`, `hours`, `ghost`, `replay` respecting `MAX_LEVERS` and date validation) + Right **Side-by-Side Scenario Comparison Matrix** separating **Current Recorded Baseline** from **Proposed Simulation Run(s)** with explicit `SIMULATED — NOT APPLIED` banner.
   - Never fabricates cost savings, carbon reductions, or resolution probabilities; unavailable values display honestly as `—`.
4. **Conflict Advisor (`/roadsync/conflicts/[id]/advisor`):**
   - Structured recommendations with evidence citations where returned, explicit advisory-only warning banner (never authoritative government decisions), and human-reviewed handoff to Scenario Lab.
