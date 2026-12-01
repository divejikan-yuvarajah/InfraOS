import { notFound } from "next/navigation";

import { ChartsPreview } from "@/components/dev/charts-preview";

export default function DevChartsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ChartsPreview />;
}
