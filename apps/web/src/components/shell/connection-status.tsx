"use client";

import { useRealtimeConnectionState } from "@/lib/realtime/connection-state";

import type { ShellCopy } from "./shell-copy";

const DOT = {
  connected: "bg-status-success-fg",
  reconnecting: "bg-status-warning-fg",
  offline: "bg-text-muted",
} as const;

/** Shows the real realtime socket state. Renders nothing when no connection was attempted. */
export function ConnectionStatus({ copy }: { copy: ShellCopy }) {
  const state = useRealtimeConnectionState();
  if (state === "idle") return null;
  const label =
    state === "connected"
      ? copy.connected
      : state === "reconnecting"
        ? copy.reconnecting
        : copy.offline;
  const tooltip =
    state === "connected"
      ? "Realtime push updates connected"
      : state === "reconnecting"
        ? "Reconnecting realtime channel; REST API remains available"
        : "Realtime push channel paused; REST API remains available";
  return (
    <span
      role="status"
      title={tooltip}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary"
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${DOT[state]}`} />
      {label}
    </span>
  );
}
