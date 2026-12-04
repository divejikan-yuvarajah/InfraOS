"use client";

import { useQuery } from "@tanstack/react-query";

import { classifyEditError } from "@/lib/projects/edit-outcome";
import { fetchContractorWorkspace, type ContractorWorkspacePayload } from "@/lib/contractors/workspace";

import { useAuthEpoch, useHasToken } from "./role-model";

export type ContractorWorkspaceState =
  | { status: "loading" }
  | { status: "forbidden" }
  | { status: "error"; onRetry: () => void }
  | { status: "ready"; data: ContractorWorkspacePayload };

/** One primary query, server-scoped. 403 means this sign-in is not a contractor organisation member; a 200 may still be "unlinked". */
export function useContractorWorkspace(): ContractorWorkspaceState {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const q = useQuery({ queryKey: ["contractors", "me", "workspace", epoch], queryFn: fetchContractorWorkspace, enabled: hasToken, retry: false });
  if (!hasToken || (q.isPending && !q.data)) return { status: "loading" };
  if (!q.data) {
    if (classifyEditError(q.error) === "denied") return { status: "forbidden" };
    return { status: "error", onRetry: () => void q.refetch() };
  }
  return { status: "ready", data: q.data };
}
