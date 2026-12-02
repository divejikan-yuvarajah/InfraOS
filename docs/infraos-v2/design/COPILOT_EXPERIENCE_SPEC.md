# INFRAOS V2 — AI Copilot: Atlas Intelligence Assistant Specification (Task 23)

**Routes:** `/copilot`, `/ai/about`, `/settings/ai`.
- **Calm 3-Column Conversational Workspace (`copilot-page-client.tsx`):** Left thread history · Center conversation + compact **AI Context Bar** (`context-chip.tsx`) + context-aware composer · Right collapsible **Citation Inspector** (`answer-sources.tsx` + `looked-at-steps.tsx`). Zero decorative AI gradients, zero fake streaming or tool calls.
- **Grounded Transparency:** Links citations directly to authorized INFRAOS records; displays honest limitation when no grounded sources exist; preserves `limit-banner.tsx` and `unavailable-state.tsx`.
- **AI Settings & About (`about-ai-page-client.tsx`, `ai-settings-page-client.tsx`):** Clean operational configuration with strict secret masking and clear model/privacy disclosures (existing OpenRouter / Qdrant / FastAPI architecture preserved).
