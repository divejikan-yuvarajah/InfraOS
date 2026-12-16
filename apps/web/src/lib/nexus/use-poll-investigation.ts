"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { NexusInvestigationDto, NexusStatus } from "@infraos/shared-types";

import { ApiError } from "@/lib/api/client";
import { getInvestigation } from "./api";

export const NEXUS_TERMINAL_STATUSES: ReadonlySet<NexusStatus> = new Set([
  "COMPLETED",
  "PARTIAL",
  "INSUFFICIENT_EVIDENCE",
  "FAILED",
  "CANCELLED",
]);

export function isTerminalNexusStatus(status?: NexusStatus | null): boolean {
  return Boolean(status && NEXUS_TERMINAL_STATUSES.has(status));
}

export const POLL_BACKOFF_MS = [1000, 2000, 4000, 5000] as const;

export type PollInvestigationState = {
  investigation: NexusInvestigationDto | null;
  loading: boolean;
  polling: boolean;
  error: ApiError | Error | null;
  refresh: () => void;
};

/**
 * Polls GET /api/v1/nexus/investigations/:id with backoff (1s -> 2s -> 4s, capped at 5s).
 * Stops automatically on terminal status or unmount, and pauses while the browser tab is hidden.
 */
export function usePollInvestigation(
  investigationId: string | null,
  options?: {
    fetcher?: (id: string, signal?: AbortSignal) => Promise<NexusInvestigationDto>;
  },
): PollInvestigationState {
  const fetcher = options?.fetcher ?? getInvestigation;
  const [state, setState] = useState<{
    id: string | null;
    investigation: NexusInvestigationDto | null;
    polling: boolean;
    error: ApiError | Error | null;
  }>({ id: null, investigation: null, polling: false, error: null });
  const [refreshTick, setRefreshTick] = useState(0);

  const attemptRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    attemptRef.current = 0;
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!investigationId) return;

    let cancelled = false;
    let isTerminal = false;
    attemptRef.current = 0;

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const nextDelayMs = () => {
      const idx = Math.min(attemptRef.current, POLL_BACKOFF_MS.length - 1);
      attemptRef.current += 1;
      return POLL_BACKOFF_MS[idx]!;
    };

    const scheduleNext = () => {
      clearTimer();
      if (cancelled || isTerminal) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        setState((prev) => ({ ...prev, id: investigationId, polling: false }));
        return;
      }
      timerRef.current = window.setTimeout(() => {
        void runOnce();
      }, nextDelayMs());
    };

    const runOnce = async () => {
      if (cancelled || isTerminal) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }

      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      try {
        const data = await fetcher(investigationId, ac.signal);
        if (cancelled) return;
        const terminal = isTerminalNexusStatus(data.status);
        setState({
          id: investigationId,
          investigation: data,
          polling: !terminal,
          error: null,
        });

        if (terminal) {
          isTerminal = true;
          clearTimer();
        } else {
          scheduleNext();
        }
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        const normalized = err instanceof Error ? err : new Error("Failed to load investigation");
        const fatal =
          err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 404);
        setState((prev) => ({
          id: investigationId,
          investigation: prev.id === investigationId ? prev.investigation : null,
          polling: !fatal,
          error: normalized,
        }));

        if (fatal) {
          isTerminal = true;
          clearTimer();
        } else {
          scheduleNext();
        }
      }
    };

    const onVisibilityChange = () => {
      if (cancelled || isTerminal) return;
      if (document.visibilityState === "hidden") {
        clearTimer();
        setState((prev) => ({ ...prev, id: investigationId, polling: false }));
      } else {
        attemptRef.current = 0;
        void runOnce();
      }
    };

    void runOnce();

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    return () => {
      cancelled = true;
      clearTimer();
      abortRef.current?.abort();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [investigationId, fetcher, refreshTick]);

  if (!investigationId) {
    return { investigation: null, loading: false, polling: false, error: null, refresh };
  }

  const matched = state.id === investigationId;
  return {
    investigation: matched ? state.investigation : null,
    loading: !matched,
    polling: matched ? state.polling : true,
    error: matched ? state.error : null,
    refresh,
  };
}
