"use client";

import { useEffect, useSyncExternalStore } from "react";

export const TEXT_SCALE_STORAGE_KEY = "infraos-text-scale";

export type TextScaleOption = {
  id: "base" | "lg" | "xl";
  label: string;
  scale: string;
  ariaLabel: string;
};

export const TEXT_SCALE_OPTIONS: readonly TextScaleOption[] = [
  { id: "base", label: "A", scale: "1", ariaLabel: "Standard text size" },
  { id: "lg", label: "A+", scale: "1.125", ariaLabel: "Large text size" },
  { id: "xl", label: "A++", scale: "1.25", ariaLabel: "Extra large text size" },
] as const;

const listeners = new Set<() => void>();

function subscribeTextScale(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === TEXT_SCALE_STORAGE_KEY) callback();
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

export function applyTextScale(scale: string): void {
  if (typeof document === "undefined") return;
  const valid = TEXT_SCALE_OPTIONS.some((opt) => opt.scale === scale);
  const resolved = valid ? scale : "1";
  document.documentElement.style.setProperty("--text-scale", resolved);
  document.documentElement.setAttribute("data-text-scale", resolved);
}

export function readStoredTextScale(): string {
  if (typeof window === "undefined") return "1";
  try {
    const saved = window.localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
    if (saved && TEXT_SCALE_OPTIONS.some((opt) => opt.scale === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return "1";
}

export function TextSizeControl({
  variant = "app",
}: {
  variant?: "app" | "public";
}) {
  const scale = useSyncExternalStore(
    subscribeTextScale,
    readStoredTextScale,
    () => "1",
  );

  useEffect(() => {
    applyTextScale(scale);
  }, [scale]);

  function handleSelect(nextScale: string) {
    applyTextScale(nextScale);
    try {
      window.localStorage.setItem(TEXT_SCALE_STORAGE_KEY, nextScale);
    } catch {
      // Ignore storage write errors
    }
    for (const listener of listeners) {
      listener();
    }
  }

  return (
    <div
      role="group"
      aria-label="Text size"
      className={
        variant === "public"
          ? "inline-flex items-center rounded-md border border-border bg-surface p-0.5"
          : "inline-flex items-center rounded-md border border-border bg-background p-0.5"
      }
    >
      {TEXT_SCALE_OPTIONS.map((opt) => {
        const active = scale === opt.scale;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelect(opt.scale)}
            aria-label={opt.ariaLabel}
            aria-pressed={active}
            className={
              active
                ? "inline-flex min-h-11 min-w-11 items-center justify-center rounded px-2 text-xs font-semibold bg-primary text-primary-foreground transition-colors cursor-pointer"
                : "inline-flex min-h-11 min-w-11 items-center justify-center rounded px-2 text-xs font-medium text-text-secondary hover:bg-surface-muted hover:text-text transition-colors cursor-pointer"
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
