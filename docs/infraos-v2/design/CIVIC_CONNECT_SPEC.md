# INFRAOS V2 — Civic Connect Specification (Task 28 — Flagship Public Service)

**Routes:** `/portal`, `/portal/public`, `/portal/map`, `/portal/projects/[slug]`, `/portal/report`, `/portal/track`, `/issues`, `/issues/[id]`.
- **Citizen Portal Hub (`/portal`, `/portal/public`):** Plain-language 3-action public home (`Explore Public Projects`, `Report an Infrastructure Issue`, `Track an Existing Report`) with explicit academic/demo platform disclosure and zero internal staff jargon.
- **Public Infrastructure Explorer (`/portal/map`, `/portal/projects/[slug]`):** Public-safe MapLibre map + accessible project list fallback using public endpoints only (zero internal layers or confidential documents).
- **Guided Issue Reporter (`/portal/report`):** FixMyStreet × GOV.UK step flow (`Problem` -> `Location with manual fallback` -> `Details/Evidence` -> `Check Answers` -> `Confirmation Reference`) with honest non-emergency disclaimer and ≥44px mobile touch targets.
- **Citizen Report Tracker (`/portal/track`):** Anti-enumeration reference lookup showing public-safe status lifecycle and public updates only (never exposing internal notes or reporter PII).
- **Staff Issue Resolution Desk (`/issues`, `/issues/[id]`):** Jira Service Management-inspired triage queue with explicit visual separation between **Internal Staff Notes** and **Citizen-Visible Updates**.
