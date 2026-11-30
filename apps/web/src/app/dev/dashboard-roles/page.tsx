import { notFound } from "next/navigation";

import { DashboardRolesPreview } from "@/components/dev/dashboard-roles-preview";

export default function DevDashboardRolesPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DashboardRolesPreview />;
}
