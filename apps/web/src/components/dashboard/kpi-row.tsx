import Link from "next/link";

import { KpiCard } from "@/components/common/kpi-card";

export type KpiRowItem = {
  id: string;
  label: string;
  /** null = the source is unavailable. Rendered as an honest unavailable state, never as 0. */
  value: number | string | null;
  href?: string;
  helperText?: string;
  unavailableReason?: string;
};

/** At most four KPI cards. Each links to the authorised record or list it came from. */
export function KpiRow({ items }: { items: readonly KpiRowItem[] }) {
  const shown = items.slice(0, 4);
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {shown.map((item) => {
        const card = (
          <KpiCard
            label={item.label}
            value={item.value ?? undefined}
            unavailable={item.value === null}
            unavailableReason={item.unavailableReason}
            helperText={item.helperText}
            className="h-full"
          />
        );
        return (
          <li key={item.id} className="min-w-0">
            {item.href ? (
              <Link
                href={item.href}
                className="block h-full min-h-11 rounded-lg focus-visible:outline-2"
              >
                {card}
              </Link>
            ) : (
              card
            )}
          </li>
        );
      })}
    </ul>
  );
}
