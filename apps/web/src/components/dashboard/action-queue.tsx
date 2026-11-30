import Link from "next/link";
import { CalendarIcon } from "lucide-react";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import { Section } from "@/components/common/section";

export type ActionQueueItem = {
  id: string;
  title: string;
  context?: string;
  status: { variant: StatusBadgeProps["variant"]; label: string };
  /** Already formatted for display. */
  dueText?: string;
  href: string;
};

export type ActionQueueProps = {
  title: string;
  items: readonly ActionQueueItem[];
  emptyText: string;
  /** Source could not be loaded. Takes priority over the empty text so "nothing to do" is never claimed falsely. */
  unavailableText?: string;
  /** Some sources missing: list shown but flagged as possibly incomplete. */
  incompleteText?: string;
  /** Short neutral note under the list, for example that only the latest items are shown. */
  note?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
};

/** Single "needs action" queue. Every row links to the record it came from. */
export function ActionQueue({
  title,
  items,
  emptyText,
  unavailableText,
  incompleteText,
  note,
  viewAllHref,
  viewAllLabel,
}: ActionQueueProps) {
  return (
    <Section
      title={title}
      actionHref={items.length > 0 ? viewAllHref : undefined}
      actionLabel={viewAllLabel}
      headingLevel="h2"
    >
      {unavailableText ? (
        <p role="status" className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">
          {unavailableText}
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-11 flex-col gap-2 px-4 py-3 hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-text">{item.title}</span>
                  {item.context ? (
                    <span className="block truncate text-sm text-text-secondary">{item.context}</span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-wrap items-center gap-3">
                  {item.dueText ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
                      <CalendarIcon aria-hidden="true" className="size-4" />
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
      {incompleteText && !unavailableText ? (
        <p className="text-sm text-text-muted">{incompleteText}</p>
      ) : null}
      {note && !unavailableText ? <p className="text-sm text-text-muted">{note}</p> : null}
    </Section>
  );
}
