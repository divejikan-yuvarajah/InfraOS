import { notFound } from "next/navigation";

import { ShellPreview } from "@/components/dev/shell-preview";

export default function DevShellPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ShellPreview />;
}
