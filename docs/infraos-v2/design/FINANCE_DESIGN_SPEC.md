# INFRAOS V2 — Finance: Fiscal Command Specification (Task 17 — Pilot)

**Routes:** `/finance`, `/finance/expenses`, `/finance/payments`.
- **Header & Fiscal Signal Strip:** Compact context bar + connected 4-cell hairline strip (`Allocated`, `Approved Expenses`, `Pending Payments`, `Paid — Provisional`) using `tabular-nums` LKR formatting and explicit provisional disclosure. Never sums totals from paginated slices.
- **Transaction Registers (`expense-register.tsx`, `payment-queue.tsx`):** Full-width right-aligned LKR tables with monospace references, project links, category tags, semantic `StatusBadge`, and inline Inspect trigger.
- **Financial Approval Desk (`finance-drawers.tsx`):** Slide-over right inspector displaying supporting documents, approval trail, review comments, optimistic-concurrency guards, and strictly role-gated maker-checker actions (no bulk payment shortcuts).
