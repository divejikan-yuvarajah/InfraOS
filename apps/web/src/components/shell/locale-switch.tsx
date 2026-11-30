"use client";

import type { AuthLocale } from "@/lib/auth/types";
import { LOCALE_NAME, WORKSPACE_LOCALES } from "@/lib/i18n/workspace-locale";
import { cn } from "cn";

const SHORT_LABEL: Record<AuthLocale, string> = {
  en: "EN",
  si: "සිං",
  ta: "த",
};

const FULL_LABEL: Record<AuthLocale, string> = {
  en: "EN",
  si: "සිංහල",
  ta: "தமிழ்",
};

export function LocaleSwitch({
  locale,
  onChange,
  ariaLabel = "Interface language",
  className,
}: {
  locale: AuthLocale;
  onChange: (next: AuthLocale) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-surface-muted p-0.5 shrink-0",
        className,
      )}
    >
      {WORKSPACE_LOCALES.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            title={LOCALE_NAME[code]}
            onClick={() => onChange(code)}
            className={cn(
              "min-h-[32px] px-2 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap",
              active
                ? "bg-surface text-text font-semibold border border-border"
                : "text-text-secondary hover:text-text border border-transparent",
            )}
          >
            <span className="sm:hidden">{SHORT_LABEL[code]}</span>
            <span className="hidden sm:inline">{FULL_LABEL[code]}</span>
          </button>
        );
      })}
    </div>
  );
}
