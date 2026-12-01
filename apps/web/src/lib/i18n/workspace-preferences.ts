"use client";

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";

export type WorkspaceDensity = "standard" | "dense";
export type WorkspaceTheme = "light" | "dark" | "system";
export type ResolvedWorkspaceTheme = "light" | "dark";

export const APP_THEME_ATTR = "data-app-theme";

const DENSITY_KEY = "infraos.workspace.density";
const REDUCED_MOTION_KEY = "infraos.workspace.reducedMotion";
const THEME_KEY = "infraos.workspace.theme";
const EVENT = "infraos:workspace-prefs";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function readDensity(): WorkspaceDensity {
  if (typeof window === "undefined") return "standard";
  try {
    const v = window.localStorage.getItem(DENSITY_KEY);
    if (v === "dense" || v === "standard") return v;
  } catch {
    /* private mode or blocked storage */
  }
  return "standard";
}

function readReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(REDUCED_MOTION_KEY) === "true";
  } catch {
    return false;
  }
}

export function readWorkspaceTheme(): WorkspaceTheme {
  if (typeof window === "undefined") return "light";
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch {
    /* private mode or blocked storage */
  }
  return "light";
}

export function resolveWorkspaceTheme(
  preference: WorkspaceTheme,
  prefersDark: boolean,
): ResolvedWorkspaceTheme {
  if (preference === "dark") return "dark";
  if (preference === "system") return prefersDark ? "dark" : "light";
  return "light";
}

export function applyAppThemeToRoot(
  resolved: ResolvedWorkspaceTheme,
  root?: HTMLElement | null,
): void {
  const target = root ?? (typeof document !== "undefined" ? document.documentElement : null);
  if (!target) return;
  target.setAttribute(APP_THEME_ATTR, resolved);
  target.style.colorScheme = resolved;
}

export function clearAppThemeFromRoot(root?: HTMLElement | null): void {
  const target = root ?? (typeof document !== "undefined" ? document.documentElement : null);
  if (!target) return;
  target.removeAttribute(APP_THEME_ATTR);
  target.style.removeProperty("color-scheme");
}

export function setWorkspaceDensity(next: WorkspaceDensity): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DENSITY_KEY, next);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function setWorkspaceReducedMotion(next: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REDUCED_MOTION_KEY, next ? "true" : "false");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function setWorkspaceTheme(next: WorkspaceTheme): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

function subscribe(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (
      e.key === DENSITY_KEY ||
      e.key === REDUCED_MOTION_KEY ||
      e.key === THEME_KEY
    ) {
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

function readSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

function subscribeSystemTheme(cb: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", cb);
    return () => mql.removeEventListener("change", cb);
  }
  return () => {};
}

export function useWorkspaceDensity(): [WorkspaceDensity, (next: WorkspaceDensity) => void] {
  const density = useSyncExternalStore<WorkspaceDensity>(subscribe, readDensity, () => "standard");
  return [density, setWorkspaceDensity];
}

export function useWorkspaceReducedMotion(): [boolean, (next: boolean) => void] {
  const reduced = useSyncExternalStore(subscribe, readReducedMotion, () => false);
  return [reduced, setWorkspaceReducedMotion];
}

export function useWorkspaceTheme(): [WorkspaceTheme, (next: WorkspaceTheme) => void] {
  const theme = useSyncExternalStore<WorkspaceTheme>(subscribe, readWorkspaceTheme, () => "light");
  return [theme, setWorkspaceTheme];
}

export function useResolvedWorkspaceTheme(): ResolvedWorkspaceTheme {
  const [preference] = useWorkspaceTheme();
  const prefersDark = useSyncExternalStore(
    subscribeSystemTheme,
    readSystemPrefersDark,
    () => false,
  );
  return resolveWorkspaceTheme(preference, prefersDark);
}

/**
 * Mounts data-app-theme on <html> while an authenticated shell is mounted
 * (so Radix portals, sonner toasts, and command palette inherit dark tokens),
 * and clears it on unmount so public/auth routes never turn dark.
 */
export function useAuthenticatedThemeRoot(): ResolvedWorkspaceTheme {
  const resolved = useResolvedWorkspaceTheme();
  useIsomorphicLayoutEffect(() => {
    applyAppThemeToRoot(resolved);
    return () => {
      clearAppThemeFromRoot();
    };
  }, [resolved]);
  return resolved;
}
