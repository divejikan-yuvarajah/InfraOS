import type { ReactNode } from "react";
import { cn } from "cn";

export type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumbs?: ReactNode;
  eyebrow?: string;
  className?: string;
};

/**
 * Calm page header for authenticated views.
 * Includes optional breadcrumb slot, plain-English title and description, and right-aligned actions.
 */
export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  eyebrow,
  className,
}: PageHeaderProps) {
  return (
    <header
      data-slot="page-header"
      className={cn("space-y-3 border-b border-border pb-5", className)}
    >
      {breadcrumbs ? (
        <nav aria-label="Breadcrumb" className="type-caption flex flex-wrap items-center gap-1.5">
          {breadcrumbs}
        </nav>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          {eyebrow ? <p className="type-eyebrow">{eyebrow}</p> : null}
          <h1 className="type-page-title text-text">{title}</h1>
          {description ? (
            <p className="type-body-small max-w-2xl text-text-secondary">
              {description}
            </p>
          ) : null}
        </div>

        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
