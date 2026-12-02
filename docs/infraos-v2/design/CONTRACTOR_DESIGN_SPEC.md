# INFRAOS V2 — Contractors: Partner Intelligence Specification (Task 18)

**Routes:** `/contractors`, `/contractors/new`, `/contractors/[id]`, `/contractors/[id]/edit`.
- **Contractor Directory (`contractors-page-client.tsx`):** Full-width Attio-inspired table with monospace registration number, organization, category, verification badge, assigned project count, and slide-over **Partner Evidence Lens** preview without losing directory filters.
- **Contractor Profile (`contractor-profile-client.tsx`):** Persistent **Contractor Identity Bar** + clean tabbed/sectioned layout (`Overview`, `Assigned Projects`, `Recorded Performance`, `Documents & Activity`) keeping recorded metrics strictly distinct from unsupported reputation scores.
- **Create / Edit Forms (`contractor-form.tsx`):** Grouped enterprise form preserving `duplicate-check-panel.tsx` and server validation.
