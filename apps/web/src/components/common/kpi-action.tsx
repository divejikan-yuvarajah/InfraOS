import Link from "next/link";
import type { ReactNode } from "react";

import { KpiCard } from "@/components/common/kpi-card";
import { cn } from "cn";

/**
 * KpiCard that can act as a filter button or a link. Keeps the dashboard KPI
 * interactions (click to filter, click to open) on the shared KpiCard look.
 */
export function KpiAction({
  label,
  value,
  hint,
  active,
  onClick,
  href,
  ariaLabel,
  loading,
}: {
  label: string;
  value?: ReactNode;
  hint?: string;
  active?: boolean;
  onClick?: () => void;
  href?: string;
  ariaLabel?: string;
  loading?: boolean;
}) {
  const card = (
    <KpiCard
      label={label}
      value={value === "" ? undefined : value}
      helperText={hint}
      loading={loading}
      className={cn(active && "border-primary")}
    />
  );
  const frame = "block h-full w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring";
  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={frame}>
        {card}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} aria-label={ariaLabel} className={frame}>
        {card}
      </button>
    );
  }
  return card;
}

export function KpiGroup({ label, columns = 5, children }: { label: string; columns?: number; children: ReactNode }) {
  const cols = columns >= 6 ? "lg:grid-cols-6" : columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5";
  return (
    <div role="group" aria-label={label} className={cn("grid grid-cols-2 gap-3", cols)}>
      {children}
    </div>
  );
}
