import type { ReactNode } from "react";

/**
 * Answer-first dashboard frame: header, at most four KPIs, one action queue beside one main panel, then recent activity.
 * 1 column on phones, 2 on tablets (KPIs), 12-column grid from lg.
 */
export function DashboardLayout({
  header,
  kpis,
  queue,
  main,
  activity,
}: {
  header: ReactNode;
  kpis: ReactNode;
  queue: ReactNode;
  main: ReactNode;
  activity: ReactNode;
}) {
  return (
    <div className="space-y-6">
      {header}
      {kpis}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">{queue}</div>
        <div className="min-w-0 lg:col-span-5">{main}</div>
      </div>
      {activity}
    </div>
  );
}
