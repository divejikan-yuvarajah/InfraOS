"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowUpRightIcon,
  CalendarIcon,
  CompassIcon,
  LayersIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import type { AuthLocale } from "@/lib/auth/types";

import { DataFreshness } from "./data-freshness";
import type { KpiRowItem } from "./kpi-row";
import type { ActionQueueItem } from "./action-queue";

/* -------------------------------------------------------------------------- */
/* 1. AtlasContextBar — Compact scope header, freshness & authorized actions  */
/* -------------------------------------------------------------------------- */

export type AtlasQuickAction = {
  label: string;
  href: string;
  primary?: boolean;
};

export type AtlasContextBarProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  locale: AuthLocale;
  freshnessLabel: string;
  updatedAt: number | string | null;
  badge?: { variant: StatusBadgeProps["variant"]; label: string };
  staleNotice?: string;
  actions?: readonly AtlasQuickAction[];
};

export function AtlasContextBar({
  eyebrow,
  title,
  description,
  locale,
  freshnessLabel,
  updatedAt,
  badge,
  staleNotice,
  actions,
}: AtlasContextBarProps) {
  return (
    <header
      data-slot="atlas-context-bar"
      className="flex flex-col gap-3 border-b border-border pb-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-text-muted">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-text">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-sm text-text-secondary">{description}</p>
          ) : null}
        </div>

        {actions && actions.length > 0 ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions.map((act) => (
              <Link
                key={act.href + act.label}
                href={act.href}
                className={
                  act.primary
                    ? "inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                    : "inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-text transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2"
                }
              >
                <span>{act.label}</span>
                <ArrowUpRightIcon aria-hidden="true" className="size-3.5 opacity-75" />
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <DataFreshness
        label={freshnessLabel}
        locale={locale}
        updatedAt={updatedAt}
        badge={badge}
        staleNotice={staleNotice}
      />
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. SignalStrip — Connected hairline metric bar (horizontal or vertical)    */
/* -------------------------------------------------------------------------- */

export type SignalStripItem = KpiRowItem & {
  tone?: "default" | "danger" | "warning" | "info" | "success";
};

function signalToneClass(tone: SignalStripItem["tone"], value: number | string | null): string {
  if (value === null) return "text-text-muted";
  const num = typeof value === "number" ? value : null;
  if (tone === "danger" && (num === null || num > 0)) return "text-[var(--status-danger-fg)]";
  if (tone === "warning" && (num === null || num > 0)) return "text-[var(--status-warning-fg)]";
  if (tone === "success") return "text-[var(--status-success-fg)]";
  if (tone === "info" && (num === null || num > 0)) return "text-[var(--status-info-fg)]";
  return "text-text";
}

export function SignalStrip({
  items,
  orientation = "horizontal",
  title,
}: {
  items: readonly SignalStripItem[];
  orientation?: "horizontal" | "vertical";
  title?: string;
}) {
  const shown = items.slice(0, 4);

  if (orientation === "vertical") {
    return (
      <section
        data-slot="signal-strip-vertical"
        className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface"
      >
        {title ? (
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-text">{title}</h2>
          </div>
        ) : null}
        <ul className="divide-y divide-border">
          {shown.map((item) => {
            const inner = (
              <div
                data-slot="kpi-card"
                className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-muted"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-text-secondary">{item.label}</p>
                  {item.value === null && item.unavailableReason ? (
                    <p className="mt-0.5 text-xs text-text-muted">{item.unavailableReason}</p>
                  ) : item.helperText ? (
                    <p className="mt-0.5 text-xs text-text-muted">{item.helperText}</p>
                  ) : null}
                </div>
                <span
                  className={`shrink-0 tabular-nums text-lg font-semibold tracking-[-0.02em] ${signalToneClass(item.tone, item.value)}`}
                >
                  {item.value === null ? "—" : item.value}
                </span>
              </div>
            );
            return (
              <li key={item.id}>
                {item.href ? (
                  <Link href={item.href} className="block focus-visible:outline-2">
                    {inner}
                  </Link>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  return (
    <section
      data-slot="signal-strip"
      aria-label={title ?? "Key operational signals"}
      className="overflow-hidden rounded-lg border border-border bg-surface"
    >
      <ul className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
        {shown.map((item, idx) => {
          const borderClasses = [
            idx >= 2 ? "sm:border-t sm:border-border lg:border-t-0" : "",
            idx % 2 === 1 ? "sm:border-l sm:border-border" : "",
            idx > 0 ? "lg:border-l lg:border-border" : "",
          ].join(" ");
          const cell = (
            <div
              data-slot="kpi-card"
              className="flex h-full min-h-[88px] flex-col justify-between gap-1.5 px-4 py-3.5 transition-colors hover:bg-surface-muted"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-text-secondary">
                  {item.label}
                </span>
                {item.href ? (
                  <ArrowUpRightIcon aria-hidden="true" className="size-3.5 shrink-0 text-text-muted" />
                ) : null}
              </div>
              <div
                className={`tabular-nums text-2xl font-bold leading-tight tracking-[-0.02em] ${signalToneClass(item.tone, item.value)}`}
              >
                {item.value === null ? "—" : item.value}
              </div>
              {item.value === null && item.unavailableReason ? (
                <p className="text-xs leading-snug text-text-muted">{item.unavailableReason}</p>
              ) : item.helperText ? (
                <p className="text-xs leading-snug text-text-muted">{item.helperText}</p>
              ) : null}
            </div>
          );
          return (
            <li key={item.id} className={`min-w-0 ${borderClasses}`}>
              {item.href ? (
                <Link href={item.href} className="block h-full focus-visible:outline-2">
                  {cell}
                </Link>
              ) : (
                cell
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. PanelShell — Calm hairline enterprise panel container                   */
/* -------------------------------------------------------------------------- */

export function PanelShell({
  title,
  count,
  actionHref,
  actionLabel,
  children,
  footer,
  className = "",
}: {
  title: string;
  count?: number;
  actionHref?: string;
  actionLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex flex-col overflow-hidden rounded-lg border border-border bg-surface ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-semibold text-text">{title}</h2>
          {count !== undefined ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-muted px-1.5 tabular-nums text-xs font-semibold text-text-secondary">
              {count}
            </span>
          ) : null}
        </div>
        {actionHref && actionLabel ? (
          <Link
            href={actionHref}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-link hover:underline focus-visible:outline-2"
          >
            <span>{actionLabel}</span>
            <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        ) : null}
      </div>
      <div className="flex-1">{children}</div>
      {footer ? (
        <div className="border-t border-border bg-surface-muted/40 px-4 py-2.5 text-xs text-text-muted">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. DecisionRail — Operational action queue with priority & deadlines       */
/* -------------------------------------------------------------------------- */

export function DecisionRail({
  title,
  items,
  totalCount,
  emptyText,
  unavailableText,
  incompleteText,
  note,
  viewAllHref,
  viewAllLabel,
  touchFriendly = false,
}: {
  title: string;
  items: readonly ActionQueueItem[];
  totalCount?: number;
  emptyText: string;
  unavailableText?: string;
  incompleteText?: string;
  note?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  /** Enlarged 44px+ card-like tap targets for mobile field roles (Inspector). */
  touchFriendly?: boolean;
}) {
  const footerNotes = [
    !unavailableText && incompleteText ? incompleteText : null,
    !unavailableText && note ? note : null,
  ].filter(Boolean);

  return (
    <PanelShell
      title={title}
      count={!unavailableText ? (totalCount ?? items.length) : undefined}
      actionHref={items.length > 0 ? viewAllHref : undefined}
      actionLabel={viewAllLabel}
      footer={
        footerNotes.length > 0 ? (
          <div className="space-y-1">
            {footerNotes.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>
        ) : undefined
      }
    >
      {unavailableText ? (
        <p role="status" className="p-4 text-sm text-text-secondary">
          {unavailableText}
        </p>
      ) : items.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">{emptyText}</p>
      ) : touchFriendly ? (
        <ul className="space-y-2 p-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-[52px] flex-col gap-2 rounded-md border border-border bg-background/60 px-3.5 py-3 transition-colors hover:border-border-strong hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-text">{item.title}</span>
                  {item.context ? (
                    <span className="mt-0.5 block truncate font-mono text-xs text-text-muted">
                      {item.context}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-wrap items-center gap-2.5">
                  {item.dueText ? (
                    <span className="inline-flex items-center gap-1 tabular-nums text-xs text-text-secondary">
                      <CalendarIcon aria-hidden="true" className="size-3.5" />
                      {item.dueText}
                    </span>
                  ) : null}
                  <StatusBadge variant={item.status.variant} label={item.status.label} size="sm" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-11 flex-col gap-1.5 px-4 py-3 transition-colors hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-text">{item.title}</span>
                  {item.context ? (
                    <span className="block truncate text-xs text-text-secondary">
                      {item.context}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-wrap items-center gap-2.5">
                  {item.dueText ? (
                    <span className="inline-flex items-center gap-1 tabular-nums text-xs text-text-secondary">
                      <CalendarIcon aria-hidden="true" className="size-3.5" />
                      {item.dueText}
                    </span>
                  ) : null}
                  <StatusBadge variant={item.status.variant} label={item.status.label} size="sm" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. DeliveryTrackList — Proportional status / pipeline bars                 */
/* -------------------------------------------------------------------------- */

export type DeliveryTrackRow = {
  id: string;
  label: string;
  count: number | null;
  width?: number;
  href?: string;
  tone?: "primary" | "success" | "warning" | "danger" | "info";
};

function trackToneFill(tone?: DeliveryTrackRow["tone"]): string {
  switch (tone) {
    case "danger":
      return "bg-[var(--infra-maroon)]";
    case "warning":
      return "bg-[var(--infra-yellow)]";
    case "success":
      return "bg-[var(--infra-green)]";
    case "info":
      return "bg-[var(--status-info-fg)]";
    default:
      return "bg-primary";
  }
}

export function inferTrackTone(key: string): DeliveryTrackRow["tone"] {
  const upper = key.toUpperCase();
  if (upper.includes("DELAY") || upper.includes("OVERDUE") || upper.includes("REJECT") || upper.includes("CANCEL")) {
    return "danger";
  }
  if (upper.includes("PENDING") || upper.includes("DRAFT") || upper.includes("REVIEW") || upper.includes("HOLD")) {
    return "warning";
  }
  if (upper.includes("COMPLET") || upper.includes("APPROV") || upper.includes("VERIF")) {
    return "success";
  }
  if (upper.includes("PROGRESS") || upper.includes("ACTIVE") || upper.includes("SUBMIT")) {
    return "primary";
  }
  return "info";
}

export function DeliveryTrackList({
  rows,
  emptyText,
}: {
  rows: readonly DeliveryTrackRow[];
  emptyText?: string;
}) {
  if (rows.length === 0) {
    return emptyText ? <p className="p-4 text-sm text-text-secondary">{emptyText}</p> : null;
  }

  return (
    <ul data-slot="delivery-tracks" className="space-y-3 p-4">
      {rows.map((row) => {
        const inner = (
          <div className="group flex min-h-10 flex-col justify-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-surface-muted">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-medium text-text-secondary group-hover:text-text">
                {row.label}
              </span>
              <span className="shrink-0 tabular-nums font-semibold text-text">
                {row.count === null ? "—" : row.count}
              </span>
            </div>
            {row.width !== undefined ? (
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${trackToneFill(row.tone ?? inferTrackTone(row.id))}`}
                  style={{ width: `${Math.max(4, Math.min(100, row.width))}%` }}
                />
              </div>
            ) : null}
          </div>
        );
        return (
          <li key={row.id}>
            {row.href ? (
              <Link href={row.href} className="block focus-visible:outline-2">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. OperationalRegister — Clean enterprise table / record register          */
/* -------------------------------------------------------------------------- */

export type RegisterRow = {
  id: string;
  code?: string;
  title: string;
  subtitle?: string;
  status?: { variant: StatusBadgeProps["variant"]; label: string };
  metaText?: string;
  href: string;
};

export function OperationalRegister({
  title,
  rows,
  emptyText,
  unavailableText,
  viewAllHref,
  viewAllLabel,
  columns = { primary: "Record", status: "Status", meta: "Updated" },
}: {
  title: string;
  rows: readonly RegisterRow[];
  emptyText: string;
  unavailableText?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  columns?: { code?: string; primary: string; status: string; meta: string };
}) {
  return (
    <PanelShell
      title={title}
      count={!unavailableText ? rows.length : undefined}
      actionHref={rows.length > 0 ? viewAllHref : undefined}
      actionLabel={viewAllLabel}
    >
      {unavailableText ? (
        <p role="status" className="p-4 text-sm text-text-secondary">
          {unavailableText}
        </p>
      ) : rows.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted/50 text-xs font-semibold uppercase tracking-[0.04em] text-text-muted">
                {columns.code ? <th className="px-4 py-2.5">{columns.code}</th> : null}
                <th className="px-4 py-2.5">{columns.primary}</th>
                <th className="px-4 py-2.5">{columns.status}</th>
                <th className="px-4 py-2.5 text-right">{columns.meta}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface-muted/70">
                  {columns.code ? (
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-text-secondary">
                      <Link href={row.href} className="hover:underline">
                        {row.code ?? "—"}
                      </Link>
                    </td>
                  ) : null}
                  <td className="max-w-md px-4 py-3">
                    <Link href={row.href} className="block min-w-0 focus-visible:outline-2">
                      <span className="block truncate font-medium text-text hover:text-link">
                        {row.title}
                      </span>
                      {row.subtitle ? (
                        <span className="block truncate text-xs text-text-secondary">
                          {row.subtitle}
                        </span>
                      ) : null}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {row.status ? (
                      <StatusBadge variant={row.status.variant} label={row.status.label} size="sm" />
                    ) : (
                      <span className="text-xs text-text-muted">—</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-xs text-text-secondary">
                    <Link href={row.href} className="inline-flex items-center gap-1 hover:text-link">
                      <span>{row.metaText ?? "→"}</span>
                      <ArrowUpRightIcon aria-hidden="true" className="size-3.5 opacity-60" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PanelShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. SpatialPulseStrip — Honest geospatial navigation to InfraMap & modules  */
/* -------------------------------------------------------------------------- */

export function SpatialPulseStrip({
  links,
}: {
  links: readonly { label: string; href: string; icon: "map" | "conflicts" | "finance" }[];
}) {
  return (
    <div
      data-slot="spatial-pulse"
      className="flex flex-wrap items-center gap-2 border-t border-border bg-surface-muted/40 px-4 py-3"
    >
      {links.map((item) => {
        const Icon =
          item.icon === "map"
            ? MapPinIcon
            : item.icon === "conflicts"
              ? CompassIcon
              : LayersIcon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text transition-colors hover:border-border-strong hover:bg-surface-muted focus-visible:outline-2"
          >
            <Icon aria-hidden="true" className="size-3.5 text-[var(--infra-orange-text)]" />
            <span>{item.label}</span>
            <ArrowUpRightIcon aria-hidden="true" className="size-3 opacity-65" />
          </Link>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. CommitmentHeroStrip — Contractor next-commitment focal strip            */
/* -------------------------------------------------------------------------- */

export function CommitmentHeroStrip({
  eyebrow,
  headline,
  meta,
  badge,
  href,
}: {
  eyebrow: string;
  headline: string;
  meta: string;
  badge?: { variant: StatusBadgeProps["variant"]; label: string };
  href: string;
}) {
  return (
    <Link
      href={href}
      data-slot="commitment-hero"
      className="flex flex-col justify-between gap-3 rounded-lg border border-border border-l-4 border-l-primary bg-surface px-4 py-3.5 transition-colors hover:bg-surface-muted sm:flex-row sm:items-center"
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-semibold uppercase tracking-[0.05em] text-text-muted">
          {eyebrow}
        </p>
        <p className="truncate text-base font-semibold text-text">{headline}</p>
        <p className="text-xs text-text-secondary">{meta}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {badge ? <StatusBadge variant={badge.variant} label={badge.label} size="sm" /> : null}
        <ArrowUpRightIcon aria-hidden="true" className="size-4 text-text-muted" />
      </div>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. EvidenceLens — Security posture & audit event rows (Super Admin)        */
/* -------------------------------------------------------------------------- */

export function EvidenceLensList({
  title,
  rows,
  emptyText,
  viewAllHref,
  viewAllLabel,
}: {
  title: string;
  rows: readonly {
    id: string;
    label: string;
    value: string | number | null;
    badge?: { variant: StatusBadgeProps["variant"]; label: string };
    unavailableText?: string;
    href?: string;
  }[];
  emptyText?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
}) {
  return (
    <PanelShell title={title} actionHref={viewAllHref} actionLabel={viewAllLabel}>
      {rows.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">{emptyText ?? "—"}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((row) => {
            const inner = (
              <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors hover:bg-surface-muted">
                <span className="inline-flex items-center gap-2 text-text-secondary">
                  <ShieldCheckIcon aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
                  <span>{row.label}</span>
                </span>
                <span className="flex items-center gap-2">
                  {row.badge ? (
                    <StatusBadge variant={row.badge.variant} label={row.badge.label} size="sm" />
                  ) : null}
                  {row.value === null ? (
                    <span className="text-xs text-text-muted">{row.unavailableText ?? "—"}</span>
                  ) : row.badge && String(row.value) === row.badge.label ? null : (
                    <span className="tabular-nums font-semibold text-text">{row.value}</span>
                  )}
                </span>
              </div>
            );
            return (
              <li key={row.id}>
                {row.href ? (
                  <Link href={row.href} className="block focus-visible:outline-2">
                    {inner}
                  </Link>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ul>
      )}
    </PanelShell>
  );
}
