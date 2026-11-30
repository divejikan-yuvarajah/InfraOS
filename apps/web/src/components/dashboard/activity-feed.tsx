import Link from "next/link";

import { Section } from "@/components/common/section";
import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";

export type ActivityFeedItem = {
  id: string;
  title: string;
  context?: string;
  status?: { variant: StatusBadgeProps["variant"]; label: string };
  /** Already formatted for display. */
  timeText?: string;
  href: string;
};

/** Recent activity from real records. Shows nothing but the empty text when there are none. */
export function ActivityFeed({
  title,
  items,
  emptyText,
}: {
  title: string;
  items: readonly ActivityFeedItem[];
  emptyText: string;
}) {
  return (
    <Section title={title}>
      {items.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-11 flex-col gap-1 px-4 py-3 hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-text">{item.title}</span>
                  {item.context ? (
                    <span className="block truncate text-sm text-text-secondary">{item.context}</span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-wrap items-center gap-3 text-sm text-text-secondary">
                  {item.timeText ? <span>{item.timeText}</span> : null}
                  {item.status ? (
                    <StatusBadge variant={item.status.variant} label={item.status.label} size="sm" />
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
