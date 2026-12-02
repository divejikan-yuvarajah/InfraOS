# INFRAOS V2 — DocTrace: Document Intelligence Studio Specification (Task 21)

**Routes:** `/documents`, `/documents/[id]`, `/documents/upload`, `/documents/processing`, `/documents/ai`.
- **Document Library (`doctrace-dashboard.tsx`):** Full-width explorer with category, project link, version pill, honest backend **Processing State Tracker** (`Uploading`, `Queued`, `Processing`, `Extracted`, `Indexed`, `Failed`, `Unavailable` — zero fake %), and authorized actions.
- **3-Panel Document Studio (`document-detail.tsx`):** Left related/version list · Center preview/honest download fallback · Right **Document Evidence Inspector** (metadata, version history, AI extractions with Carbon-style AI transparency badge strictly separating raw text from AI interpretation).
- **Security:** Document text treated as untrusted data; preserves download authorization and existing AI service.
