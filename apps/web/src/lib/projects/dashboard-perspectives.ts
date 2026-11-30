export type CommandViewMode =
  | "ROLE_DEFAULT"
  | "CIVIC_COMMAND"
  | "SUPER_ADMIN"
  | "GOV_ADMIN"
  | "AGENCY_OFFICER"
  | "PROJECT_MANAGER"
  | "CONTRACTOR"
  | "INSPECTOR";

export type EffectiveView = Exclude<CommandViewMode, "ROLE_DEFAULT">;

const ROLE_VIEWS: readonly EffectiveView[] = [
  "SUPER_ADMIN",
  "GOV_ADMIN",
  "AGENCY_OFFICER",
  "PROJECT_MANAGER",
  "CONTRACTOR",
  "INSPECTOR",
];

/** The perspective a signed-in role opens by default. Unknown roles fall back to the civic overview. */
export function roleDefaultView(userRole: string): EffectiveView {
  return (ROLE_VIEWS as readonly string[]).includes(userRole)
    ? (userRole as EffectiveView)
    : "CIVIC_COMMAND";
}

export function resolveEffectiveView(
  viewMode: CommandViewMode,
  userRole: string,
): EffectiveView {
  return viewMode === "ROLE_DEFAULT" ? roleDefaultView(userRole) : viewMode;
}

/** Only platform and government administrators may preview every perspective. Unchanged rule; the server still enforces data scope. */
export function canPreviewAllRoles(userRole: string): boolean {
  return userRole === "SUPER_ADMIN" || userRole === "GOV_ADMIN";
}

/** Perspectives a role may switch to. Order is the display order. */
export function perspectiveIdsFor(userRole: string): EffectiveView[] {
  if (canPreviewAllRoles(userRole)) {
    return ["CIVIC_COMMAND", ...ROLE_VIEWS];
  }
  const own = roleDefaultView(userRole);
  return own !== "CIVIC_COMMAND" ? [own, "CIVIC_COMMAND"] : ["CIVIC_COMMAND"];
}

/** Views rendered with the shared answer-first dashboard layout (Phase 3A and 3B: every role view). Only the civic overview keeps the legacy page. */
export function usesSharedDashboardLayout(view: EffectiveView): boolean {
  return view !== "CIVIC_COMMAND";
}
