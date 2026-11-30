"use client";

/**
 * Compatibility wrapper. The authenticated shell now lives in `components/shell/`.
 * Kept so existing page imports (`StaffWorkspaceShell`, `WorkspaceCrumb`) keep working.
 */
export { AppShell as StaffWorkspaceShell } from "@/components/shell/app-shell";
export type { WorkspaceCrumb } from "@/components/shell/breadcrumbs";
