/**
 * Design foundation tokens for TS consumers & contrast QA (Phase 1).
 * CSS source of truth: apps/web/src/styles/tokens.css
 */

export const FOUNDATION_COLORS = {
  background: "#f8fafc",
  surface: "#ffffff",
  surfaceMuted: "#f1f5f9",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  text: "#111827",
  textSecondary: "#334155",
  textMuted: "#526071",
  primary: "#ff5b00",
  primaryForeground: "#111827",
  linkForeground: "#b63d00",
  destructive: "#8c1f28",
  destructiveForeground: "#ffffff",
  status: {
    success: { bg: "#ecfdf3", fg: "#166b30", border: "#86efac" },
    warning: { bg: "#fff8e6", fg: "#6c5311", border: "#fcd34d" },
    danger: { bg: "#fdecee", fg: "#8c1f28", border: "#f5b7be" },
    info: { bg: "#eff6ff", fg: "#1e40af", border: "#bfdbfe" },
    neutral: { bg: "#f1f5f9", fg: "#334155", border: "#cbd5e1" },
  },
} as const;

export const FONT_STACK = {
  sans: "var(--font-family-sans)",
  mono: "var(--font-family-mono)",
} as const;

export const RADIUS_SCALE = {
  sm: "0.375rem",
  md: "0.5rem",
  lg: "0.75rem",
} as const;

export const SHADOW_SCALE = {
  none: "none",
  sm: "0 4px 16px rgb(17 24 39 / 0.08)",
} as const;

export const CONTAINER_MAX = {
  prose: "42rem",
  form: "32rem",
  content: "48rem",
  dashboard: "90rem",
  full: "100%",
} as const;

export const Z_INDEX = {
  base: 0,
  sticky: 20,
  mapControls: 30,
  dropdown: 40,
  overlay: 50,
  modal: 50,
  toast: 60,
  skipLink: 70,
} as const;

export const MOTION_MS = {
  fast: 150,
  normal: 200,
  slow: 300,
} as const;

/** Sample strings for manual mixed-script rendering checks (not i18n). */
export const MIXED_SCRIPT_SAMPLES = {
  agencyEn:
    "Road Development Authority — Western Province Corridor Coordination Unit",
  agencyTa: "சாலை அபிவிருத்தி அதிகாரசபை",
  agencySi: "මහාමාර්ග අධිකාරිය",
  projectEn: "Colombo Outer Circular Expressway — Segment 3 Resurfacing",
} as const;
