# INFRAOS V2 — Trust & Operations Centre Specification (Task 25)

**Routes:** `/admin/audit-logs`, `/admin/security-alerts`, `/admin/system`.
- **Audit Chronicle (`/admin/audit-logs`):** Immutable chronological table (`Timestamp`, `Actor`, `Action`, `Resource`, `Outcome`, `Inspect`) with faceted filters and slide-over **Event Evidence Inspector** redacting secrets/tokens and showing before/after diffs only when recorded.
- **Security Alerts (`/admin/security-alerts`):** Honest event triage distinguishing recorded alerts from confirmed incidents (zero fabricated threat scores).
- **Service Health Grid (`/admin/system`):** Genuine probe states (`Responding`, `Degraded`, `Unavailable`, `Unknown`, `Last Checked`) — never fabricating uptime % or latency history.
