import type { Metadata } from "next";
import { Suspense } from "react";

import { NexusWorkspaceClient } from "@/components/nexus/nexus-workspace-client";

export const metadata: Metadata = {
  title: "NEXUS Decision Intelligence",
  description:
    "Multi-agent read-only infrastructure investigation workspace with real tool provenance, document grounding, and deterministic scenarios.",
};

export default function NexusPage() {
  return (
    <Suspense fallback={null}>
      <NexusWorkspaceClient />
    </Suspense>
  );
}
