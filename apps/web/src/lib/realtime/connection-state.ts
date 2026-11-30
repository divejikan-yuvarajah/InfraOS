import { useSyncExternalStore } from "react";

/** Real socket connection state. "idle" = no connection attempted (signed out, preview, no API URL). */
export type RealtimeConnectionState = "idle" | "connected" | "reconnecting" | "offline";

let current: RealtimeConnectionState = "idle";
const listeners = new Set<() => void>();

export function setRealtimeConnectionState(next: RealtimeConnectionState): void {
  if (next === current) return;
  current = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRealtimeConnectionState(): RealtimeConnectionState {
  return useSyncExternalStore(subscribe, () => current, () => "idle");
}
