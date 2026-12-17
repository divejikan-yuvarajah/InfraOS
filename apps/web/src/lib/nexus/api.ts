import type {
  AiLanguage,
  NexusDecision,
  NexusExecutiveBriefDto,
  NexusInvestigationDto,
  NexusStatus,
  NexusSubject,
} from "@infraos/shared-types";

import { ApiError, apiClient } from "@/lib/api/client";
import { getAuthEpoch, getMemoryAccessToken } from "@/lib/auth/state";
import type { Handoff, HandoffTarget } from "@/lib/roadsync/advisor";

export type StartInvestigationPayload = NexusSubject & { language?: AiLanguage };

export type StartInvestigationResponse = {
  id: string;
  status: "QUEUED";
};

export type CancelInvestigationResponse = {
  id: string;
  status: NexusStatus;
  cancelled: boolean;
};

export type ListInvestigationsResponse = {
  items: NexusInvestigationDto[];
  total: number;
  page: number;
  limit: number;
};

function guard() {
  const atEpoch = getAuthEpoch();
  const tokenAtStart = getMemoryAccessToken();
  if (!tokenAtStart) throw new ApiError("sign-in is required", 401, { code: "AUTH_REQUIRED" });
  return { atEpoch, tokenAtStart };
}

function moved(atEpoch: number, tokenAtStart: string) {
  if (getAuthEpoch() !== atEpoch || getMemoryAccessToken() !== tokenAtStart) {
    throw new ApiError("session moved", 401, { code: "AUTH_REQUIRED" });
  }
}

async function call<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const { atEpoch, tokenAtStart } = guard();
  const payload = await apiClient<{ data: T }>(`/api/v1${path}`, {
    method,
    authenticated: true,
    ...(body !== undefined ? { body } : {}),
    ...(signal ? { signal } : {}),
  });
  moved(atEpoch, tokenAtStart);
  return payload.data;
}

export const startInvestigation = (payload: StartInvestigationPayload) =>
  call<StartInvestigationResponse>("POST", "/nexus/investigations", payload);

export const getInvestigation = (id: string, signal?: AbortSignal) =>
  call<NexusInvestigationDto>("GET", `/nexus/investigations/${encodeURIComponent(id)}`, undefined, signal);

export const cancelInvestigation = (id: string) =>
  call<CancelInvestigationResponse>("POST", `/nexus/investigations/${encodeURIComponent(id)}/cancel`, {});

export const listInvestigations = (params?: { page?: number; limit?: number }, signal?: AbortSignal) => {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.limit) sp.set("limit", String(params.limit));
  const q = sp.toString();
  return call<ListInvestigationsResponse>("GET", `/nexus/investigations${q ? `?${q}` : ""}`, undefined, signal);
};

export type RecordDecisionPayload = {
  action: "accept" | "reject" | "defer";
  alternativeKey?: "A" | "B" | "C";
  reasonCode?: string;
};

export type RecordDecisionResponse = {
  decision: NexusDecision;
  handoff?: Handoff;
};

export const recordDecision = (
  id: string,
  payload: RecordDecisionPayload,
  target?: HandoffTarget,
) => {
  const q = target ? `?target=${encodeURIComponent(target)}` : "";
  return call<RecordDecisionResponse>(
    "POST",
    `/nexus/investigations/${encodeURIComponent(id)}/decision${q}`,
    payload,
  );
};

export const generateExecutiveBrief = (language?: AiLanguage) =>
  call<NexusExecutiveBriefDto>(
    "POST",
    "/nexus/briefs/executive",
    language ? { language } : {},
  );
