import { notFound } from "next/navigation";

import { DashboardPmPreview } from "@/components/dev/dashboard-pm-preview";

export default function DevDashboardPmPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DashboardPmPreview />;
}
