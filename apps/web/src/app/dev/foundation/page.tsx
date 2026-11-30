import { notFound } from "next/navigation";
import { Phase1FoundationPreview } from "@/components/dev/phase1-foundation-preview";

export default function DevFoundationPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <Phase1FoundationPreview />;
}
