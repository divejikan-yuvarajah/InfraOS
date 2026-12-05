"use client";

import { useSyncExternalStore } from "react";

export type ViewMode = "simple" | "advanced";

export const VIEW_MODE_STORAGE_KEY = "infraos-view-mode";

const listeners = new Set<() => void>();

function subscribeViewMode(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === VIEW_MODE_STORAGE_KEY) callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function readStoredViewMode(): ViewMode {
  if (typeof window === "undefined") return "advanced";
  try {
    const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (saved === "simple" || saved === "advanced") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "advanced";
}

export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
  const mode = useSyncExternalStore<ViewMode>(
    subscribeViewMode,
    readStoredViewMode,
    () => "advanced",
  );

  function setMode(next: ViewMode) {
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    for (const listener of listeners) {
      listener();
    }
  }

  return [mode, setMode];
}

export function ViewModeToggle() {
  const [mode, setMode] = useViewMode();

  return (
    <div
      role="group"
      aria-label="Navigation detail level"
      className="hidden md:inline-flex items-center rounded-md border border-border bg-background p-0.5"
    >
      {(["simple", "advanced"] as const).map((option) => {
        const active = mode === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => setMode(option)}
            aria-pressed={active}
            className={
              active
                ? "inline-flex min-h-11 items-center justify-center rounded px-2.5 text-xs font-semibold bg-primary text-primary-foreground capitalize transition-colors cursor-pointer"
                : "inline-flex min-h-11 items-center justify-center rounded px-2.5 text-xs font-medium text-text-secondary hover:bg-surface-muted hover:text-text capitalize transition-colors cursor-pointer"
            }
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
