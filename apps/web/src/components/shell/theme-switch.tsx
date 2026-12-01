"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import type { KeyboardEvent } from "react";

import type { AuthLocale } from "@/lib/auth/types";
import {
  useWorkspaceTheme,
  type WorkspaceTheme,
} from "@/lib/i18n/workspace-preferences";
import { cn } from "@/lib/utils";

export const THEME_OPTIONS: readonly WorkspaceTheme[] = [
  "light",
  "dark",
  "system",
] as const;

export type ThemeSwitchCopy = {
  groupLabel: string;
  light: string;
  dark: string;
  system: string;
};

export const THEME_SWITCH_COPY: Record<AuthLocale, ThemeSwitchCopy> = {
  en: {
    groupLabel: "Appearance theme",
    light: "Light",
    dark: "Dark",
    system: "System",
  },
  si: {
    groupLabel: "පෙනුම තේමාව",
    light: "ආලෝක",
    dark: "අඳුරු",
    system: "පද්ධති",
  },
  ta: {
    groupLabel: "தோற்ற தீம்",
    light: "ஒளி",
    dark: "இருள்",
    system: "கணினி",
  },
};

export function nextThemeForKey(
  current: WorkspaceTheme,
  key: string,
): WorkspaceTheme | null {
  const idx = THEME_OPTIONS.indexOf(current);
  if (idx === -1) return null;
  if (key === "ArrowRight" || key === "ArrowDown") {
    return THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length] ?? "light";
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return (
      THEME_OPTIONS[(idx - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length] ??
      "light"
    );
  }
  if (key === "Home") return THEME_OPTIONS[0];
  if (key === "End") return THEME_OPTIONS[THEME_OPTIONS.length - 1];
  return null;
}

export type ThemeSwitchProps = {
  locale?: AuthLocale;
  value?: WorkspaceTheme;
  onChange?: (next: WorkspaceTheme) => void;
  compact?: boolean;
  className?: string;
};

export function ThemeSwitch({
  locale = "en",
  value,
  onChange,
  compact = false,
  className,
}: ThemeSwitchProps) {
  const [storedTheme, setStoredTheme] = useWorkspaceTheme();
  const active: WorkspaceTheme = value ?? storedTheme;
  const setTheme = onChange ?? setStoredTheme;
  const copy = THEME_SWITCH_COPY[locale] ?? THEME_SWITCH_COPY.en;

  const items: ReadonlyArray<{
    id: WorkspaceTheme;
    label: string;
    Icon: typeof SunIcon;
  }> = [
    { id: "light", label: copy.light, Icon: SunIcon },
    { id: "dark", label: copy.dark, Icon: MoonIcon },
    { id: "system", label: copy.system, Icon: MonitorIcon },
  ];

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    current: WorkspaceTheme,
  ) {
    const next = nextThemeForKey(current, event.key);
    if (!next) return;
    event.preventDefault();
    setTheme(next);
    const group = event.currentTarget.parentElement;
    const target = group?.querySelector<HTMLButtonElement>(
      `[data-theme-option="${next}"]`,
    );
    target?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={copy.groupLabel}
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-surface-muted p-0.5",
        compact ? "w-full justify-between" : "",
        className,
      )}
    >
      {items.map(({ id, label, Icon }) => {
        const checked = active === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={checked}
            data-theme-option={id}
            tabIndex={checked ? 0 : -1}
            onClick={() => setTheme(id)}
            onKeyDown={(e) => handleKeyDown(e, id)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-[5px] font-medium transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)] cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-1 focus-visible:ring-offset-surface",
              compact ? "flex-1 px-2 py-1.5 text-xs" : "px-2.5 py-1.5 text-xs",
              checked
                ? "bg-surface text-text shadow-2xs border border-border"
                : "border border-transparent text-text-muted hover:text-text",
            )}
          >
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
