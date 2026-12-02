"use client";

import { SearchIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";

export type FilterSelectOption = {
  value: string;
  label: string;
};

export type FilterSelectConfig = {
  key: string;
  label: string;
  value: string;
  options: readonly FilterSelectOption[];
  onChange: (value: string) => void;
};

export type ActiveFilterChip = {
  key: string;
  label: string;
  onRemove: () => void;
};

type Props = {
  q?: string;
  onQChange?: (value: string) => void;
  searchPlaceholder?: string;
  selects?: readonly FilterSelectConfig[];
  activeChips?: readonly ActiveFilterChip[];
  actions?: ReactNode;
  onReset?: () => void;
  hasActiveFilters?: boolean;
};

export function FilterBar({
  q,
  onQChange,
  searchPlaceholder = "Search…",
  selects = [],
  activeChips = [],
  actions,
  onReset,
  hasActiveFilters,
}: Props) {
  const showReset = Boolean(onReset && (hasActiveFilters || activeChips.length > 0));

  return (
    <div
      role="search"
      className="rounded-lg border border-border bg-surface p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        {onQChange ? (
          <div className="relative min-w-[200px] flex-1">
            <SearchIcon aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              type="search"
              value={q ?? ""}
              onChange={(e) => onQChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm text-text placeholder:text-text-muted transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)] hover:border-border-strong focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>
        ) : null}

        {selects.map((sel) => (
          <select
            key={sel.key}
            value={sel.value}
            onChange={(e) => sel.onChange(e.target.value)}
            aria-label={sel.label}
            className="h-9 min-w-[140px] rounded-md border border-border bg-background px-3 text-sm text-text transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)] hover:border-border-strong focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {sel.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ))}

        {showReset ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)] hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
          >
            <XIcon aria-hidden="true" className="h-3.5 w-3.5" />
            Reset
          </button>
        ) : null}

        {actions ? (
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        ) : null}
      </div>

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              aria-label={`Remove filter ${chip.label}`}
              className="inline-flex min-h-[26px] items-center gap-1 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-text-secondary transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)] hover:border-border-strong hover:text-text focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring cursor-pointer"
            >
              <span>{chip.label}</span>
              <XIcon aria-hidden="true" className="size-3" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
