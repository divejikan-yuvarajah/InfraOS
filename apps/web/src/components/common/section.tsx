import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "lucide-react";
import { cn } from "cn";

export type SectionProps = {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  action?: ReactNode;
  headingLevel?: "h2" | "h3";
  id?: string;
  children: ReactNode;
  className?: string;
};

/**
 * Titled content block with optional description and action link ("View all").
 */
export function Section({
  title,
  description,
  actionHref,
  actionLabel = "View all",
  action,
  headingLevel = "h2",
  id,
  children,
  className,
}: SectionProps) {
  const Heading = headingLevel;
  const headingId = id ? `${id}-heading` : undefined;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-slot="section"
      className={cn("space-y-4", className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <Heading id={headingId} className="type-section-title text-text">
            {title}
          </Heading>
          {description ? (
            <p className="type-body-small text-text-secondary">{description}</p>
          ) : null}
        </div>

        {action ? (
          <div className="shrink-0">{action}</div>
        ) : actionHref ? (
          <Link
            href={actionHref}
            className="type-label inline-flex shrink-0 items-center gap-1 text-link hover:underline"
          >
            <span>{actionLabel}</span>
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        ) : null}
      </div>

      <div>{children}</div>
    </section>
  );
}
