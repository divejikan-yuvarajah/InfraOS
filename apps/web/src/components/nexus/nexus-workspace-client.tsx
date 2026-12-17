"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  BanIcon,
  ClockIcon,
  CloudOffIcon,
  Loader2Icon,
  LockIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  RefreshCwIcon,
} from "lucide-react";
import type { NexusAgentKey, NexusEvent, NexusInvestigationDto } from "@infraos/shared-types";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { StatusBadge } from "@/components/common/status-badge";
import { LimitBanner } from "@/components/copilot/limit-banner";
import { ApiError } from "@/lib/api/client";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import {
  cancelInvestigation,
  listInvestigations,
  startInvestigation,
} from "@/lib/nexus/api";
import { fillNexusTemplate, getNexusCopy, type NexusMessages } from "@/lib/nexus/messages";
import {
  isTerminalNexusStatus,
  usePollInvestigation,
} from "@/lib/nexus/use-poll-investigation";
import { AgentActivityTimeline } from "./agent-activity-timeline";
import { DecisionBrief } from "./decision-brief";
import { DecisionPanel } from "./decision-panel";
import { EvidenceInspector } from "./evidence-inspector";
import { NexusComposer } from "./nexus-composer";
import { ScenarioComparison } from "./scenario-comparison";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

type GateBannerState = {
  kind: "rate_limited" | "budget_exceeded" | "disabled" | "unavailable";
  untilMs?: number | null;
  resetsAt?: string;
  messageOverride?: string;
};

/** Identifies agents that did not finish cleanly from real persisted events. */
export function incompleteAgentsFromEvents(events: readonly NexusEvent[]): NexusAgentKey[] {
  const started = new Set<NexusAgentKey>();
  const finishedOk = new Set<NexusAgentKey>();
  const failedOrDenied = new Set<NexusAgentKey>();

  for (const ev of events) {
    if (ev.kind === "AGENT_START") started.add(ev.agent);
    if (ev.kind === "AGENT_END" && ev.status === "OK") finishedOk.add(ev.agent);
    if (ev.status === "ERROR" || ev.status === "DENIED" || ev.status === "UNAVAILABLE") {
      failedOrDenied.add(ev.agent);
    }
  }

  for (const a of started) {
    if (!finishedOk.has(a)) failedOrDenied.add(a);
  }
  return [...failedOrDenied];
}

function parseGateError(err: ApiError, copy: NexusMessages): GateBannerState | "forbidden" | null {
  if (err.status === 403) return "forbidden";
  const details = (err.details ?? {}) as Record<string, unknown>;
  const code = String(err.code ?? details.code ?? "");

  if (code === "AI_CONCURRENCY_EXCEEDED") {
    return { kind: "rate_limited", messageOverride: copy.notices.concurrencyBody };
  }
  if (code === "AI_RATE_LIMITED" || err.status === 429) {
    const retryAfter = Number(details.retryAfterSeconds ?? 60);
    return {
      kind: "rate_limited",
      untilMs: Date.now() + Math.max(1, retryAfter) * 1000,
    };
  }
  if (code === "AI_BUDGET_EXCEEDED") {
    return {
      kind: "budget_exceeded",
      resetsAt: typeof details.resetsAt === "string" ? details.resetsAt : undefined,
    };
  }
  if (code === "FEATURE_DISABLED") {
    return { kind: "disabled" };
  }
  if (code === "MODEL_NOT_CONFIGURED" || err.status === 503) {
    return { kind: "unavailable" };
  }
  return null;
}

export function NexusWorkspaceClient({
  initialInvestigation,
  initialPermissionDenied = false,
  initialGateBanner = null,
}: {
  initialInvestigation?: NexusInvestigationDto | null;
  initialPermissionDenied?: boolean;
  initialGateBanner?: GateBannerState | null;
} = {}) {
  const [locale] = useWorkspaceLocale();
  const copy = getNexusCopy(locale);
  const searchParams = useSearchParams();

  const initialLocked = useMemo(() => {
    const cid = searchParams?.get("conflictId")?.trim();
    if (cid && OBJECT_ID_RE.test(cid)) return { kind: "conflict" as const, conflictId: cid };
    const pid = searchParams?.get("projectId")?.trim();
    if (pid && OBJECT_ID_RE.test(pid)) return { kind: "project" as const, projectId: pid };
    return null;
  }, [searchParams]);

  const [lockedSubject, setLockedSubject] = useState(initialLocked);
  const [question, setQuestion] = useState("");
  const [activeId, setActiveId] = useState<string | null>(initialInvestigation?.id ?? null);
  const [recent, setRecent] = useState<NexusInvestigationDto[]>([]);
  const [starting, setStarting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(initialPermissionDenied);
  const [gateBanner, setGateBanner] = useState<GateBannerState | null>(initialGateBanner);
  const [startError, setStartError] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [selectedSourceN, setSelectedSourceN] = useState<number | null>(null);
  const [warmingUpForId, setWarmingUpForId] = useState<string | null>(null);

  const poll = usePollInvestigation(initialInvestigation ? null : activeId);
  const investigation = initialInvestigation ?? poll.investigation;

  const isRunning = Boolean(investigation && !isTerminalNexusStatus(investigation.status));
  const isPermissionDenied =
    permissionDenied || (poll.error instanceof ApiError && poll.error.status === 403);
  const warmingUp = Boolean(
    investigation &&
      !isTerminalNexusStatus(investigation.status) &&
      investigation.events.length === 0 &&
      warmingUpForId === investigation.id,
  );

  // Load recent investigations on mount (unless test passed an initialInvestigation)
  const reloadRecent = useCallback(() => {
    if (initialInvestigation) return;
    listInvestigations({ page: 1, limit: 10 })
      .then((res) => {
        setRecent(res.items);
        setPermissionDenied(false);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 403) {
          setPermissionDenied(true);
        }
      });
  }, [initialInvestigation]);

  useEffect(() => {
    reloadRecent();
  }, [reloadRecent]);

  // Refresh recent list once an active investigation hits terminal status
  useEffect(() => {
    if (investigation && isTerminalNexusStatus(investigation.status)) {
      reloadRecent();
    }
  }, [investigation?.status, investigation, reloadRecent]);

  // Show distinct "Waiting for the AI service" notice when QUEUED/RUNNING with 0 events for >5s
  useEffect(() => {
    if (!investigation || isTerminalNexusStatus(investigation.status) || investigation.events.length > 0) {
      return;
    }
    const targetId = investigation.id;
    const timer = window.setTimeout(() => setWarmingUpForId(targetId), 5000);
    return () => window.clearTimeout(timer);
  }, [investigation]);

  const handleStart = async () => {
    setStarting(true);
    setGateBanner(null);
    setStartError(null);
    setSelectedSourceN(null);

    try {
      const payload = lockedSubject
        ? { ...lockedSubject, language: locale }
        : { kind: "question" as const, text: question.trim(), language: locale };
      const res = await startInvestigation(payload);
      setActiveId(res.id);
      if (!lockedSubject) setQuestion("");
      reloadRecent();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const parsed = parseGateError(err, copy);
        if (parsed === "forbidden") {
          setPermissionDenied(true);
        } else if (parsed) {
          setGateBanner(parsed);
        } else {
          setStartError(err.message || copy.notices.failedBody);
        }
      } else {
        setStartError(copy.notices.failedBody);
      }
    } finally {
      setStarting(false);
    }
  };

  const handleCancel = async () => {
    if (!investigation) return;
    setCancelling(true);
    try {
      await cancelInvestigation(investigation.id);
      poll.refresh();
    } finally {
      setCancelling(false);
    }
  };

  const handleSelectSource = (n: number) => {
    setSelectedSourceN(n);
    setInspectorOpen(true);
  };

  const partialAgents = useMemo(() => {
    if (investigation?.status !== "PARTIAL") return [];
    return incompleteAgentsFromEvents(investigation.events).map((a) => copy.agents[a]);
  }, [investigation, copy.agents]);

  return (
    <StaffWorkspaceShell
      title={copy.page.title}
      description={copy.page.subtitle}
      wide
      breadcrumbs={[{ label: copy.page.breadcrumb }]}
      context={
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="info" size="sm" label={copy.page.readOnlyBadge} />
          {investigation ? (
            <StatusBadge
              variant={
                investigation.status === "COMPLETED"
                  ? "success"
                  : investigation.status === "FAILED"
                    ? "danger"
                    : investigation.status === "CANCELLED"
                      ? "neutral"
                      : investigation.status === "PARTIAL" || investigation.status === "INSUFFICIENT_EVIDENCE"
                        ? "warning"
                        : "info"
              }
              size="sm"
              label={copy.status[investigation.status]}
            />
          ) : null}
        </div>
      }
      actions={
        <button
          type="button"
          onClick={() => setInspectorOpen((v) => !v)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
        >
          {inspectorOpen ? (
            <PanelRightCloseIcon aria-hidden="true" className="size-3.5" />
          ) : (
            <PanelRightOpenIcon aria-hidden="true" className="size-3.5" />
          )}
          <span>{inspectorOpen ? copy.page.hideInspector : copy.page.showInspector}</span>
        </button>
      }
    >
      <div className="space-y-4">
        {/* Permission denied state */}
        {isPermissionDenied ? (
          <section
            role="alert"
            className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-5 text-[var(--status-danger-fg)]"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <LockIcon aria-hidden="true" className="size-4 shrink-0" />
              <span>{copy.notices.forbiddenHeading}</span>
            </div>
            <p className="mt-1.5 text-xs">{copy.notices.forbiddenBody}</p>
          </section>
        ) : (
          <>
            <NexusComposer
              question={question}
              onQuestionChange={setQuestion}
              lockedSubject={lockedSubject}
              onClearSubject={() => setLockedSubject(null)}
              starting={starting}
              isRunning={isRunning}
              cancelling={cancelling}
              disabled={isPermissionDenied}
              onStart={handleStart}
              onCancel={handleCancel}
              recent={recent}
              selectedId={activeId}
              onSelectRecent={(id) => {
                setActiveId(id);
                setSelectedSourceN(null);
              }}
              copy={copy}
            />

            {/* Gate limit banner (reusing existing LimitBanner) */}
            {gateBanner ? (
              <LimitBanner
                kind={gateBanner.kind}
                locale={locale}
                untilMs={gateBanner.untilMs}
                resetsAt={gateBanner.resetsAt}
                messageOverride={gateBanner.messageOverride}
              />
            ) : null}

            {/* Generic start error */}
            {startError ? (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs text-[var(--status-danger-fg)]"
              >
                <span className="inline-flex items-center gap-2">
                  <AlertTriangleIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{startError}</span>
                </span>
              </div>
            ) : null}

            {/* Distinct AI service warming-up notice (NOT an agent step) */}
            {warmingUp ? (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-3 text-xs text-[var(--status-info-fg)]"
              >
                <ClockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">{copy.notices.warmingUpTitle}</p>
                  <p className="mt-0.5">{copy.notices.warmingUpBody}</p>
                </div>
              </div>
            ) : null}

            {/* Lifecycle status banners */}
            {investigation?.status === "QUEUED" && !warmingUp ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-2.5 text-xs text-[var(--status-info-fg)]"
              >
                <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin shrink-0" />
                <span>{copy.notices.queuedBody}</span>
              </div>
            ) : null}

            {investigation?.status === "RUNNING" && !warmingUp ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-2.5 text-xs text-[var(--status-info-fg)]"
              >
                <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin shrink-0" />
                <span>{copy.notices.runningBody}</span>
              </div>
            ) : null}

            {investigation?.status === "PARTIAL" ? (
              <div
                role="status"
                className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 text-xs text-[var(--status-warning-fg)]"
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangleIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{copy.notices.partialHeading}</span>
                </div>
                <p className="mt-1">
                  {partialAgents.length > 0
                    ? fillNexusTemplate(copy.notices.partialAgents, {
                        agents: partialAgents.join(", "),
                      })
                    : copy.notices.partialGeneral}
                </p>
              </div>
            ) : null}

            {investigation?.status === "INSUFFICIENT_EVIDENCE" ? (
              <div
                role="status"
                className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 text-xs text-[var(--status-warning-fg)]"
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangleIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{copy.notices.insufficientHeading}</span>
                </div>
                <p className="mt-1">{copy.notices.insufficientBody}</p>
              </div>
            ) : null}

            {investigation?.status === "FAILED" ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3 text-xs text-[var(--status-danger-fg)]"
              >
                <div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CloudOffIcon aria-hidden="true" className="size-4 shrink-0" />
                    <span>{copy.notices.failedHeading}</span>
                  </div>
                  <p className="mt-1">{copy.notices.failedBody}</p>
                </div>
                <button
                  type="button"
                  onClick={poll.refresh}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-[var(--status-danger-border)] bg-surface px-2.5 text-xs font-semibold text-text hover:bg-surface-muted cursor-pointer"
                >
                  <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                  <span>{copy.notices.retry}</span>
                </button>
              </div>
            ) : null}

            {investigation?.status === "CANCELLED" ? (
              <div
                role="status"
                className="rounded-lg border border-border bg-surface-muted px-4 py-3 text-xs text-text-secondary"
              >
                <div className="flex items-center gap-1.5 font-semibold text-text">
                  <BanIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{copy.notices.cancelledHeading}</span>
                </div>
                <p className="mt-1">{copy.notices.cancelledBody}</p>
              </div>
            ) : null}

            {/* Responsive 3-column desktop (>=1280px), 2-column tablet, stacked mobile */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5 xl:col-span-4">
                <AgentActivityTimeline
                  events={investigation?.events ?? []}
                  hasInvestigation={Boolean(investigation)}
                  copy={copy}
                />
              </div>

              <div className={inspectorOpen ? "md:col-span-7 xl:col-span-5 space-y-4" : "md:col-span-7 xl:col-span-8 space-y-4"}>
                <DecisionBrief
                  brief={investigation?.brief}
                  selectedSourceN={selectedSourceN}
                  onSelectSource={handleSelectSource}
                  copy={copy}
                />

                {investigation?.brief && investigation.brief.alternatives.length > 0 ? (
                  <ScenarioComparison
                    alternatives={investigation.brief.alternatives}
                    recommendation={investigation.brief.recommendation}
                    selectedSourceN={selectedSourceN}
                    onSelectSource={handleSelectSource}
                    copy={copy}
                  />
                ) : null}

                {investigation &&
                (investigation.status === "COMPLETED" || investigation.status === "PARTIAL") &&
                investigation.brief ? (
                  <DecisionPanel
                    investigation={investigation}
                    onDecisionRecorded={() => {
                      poll.refresh();
                      reloadRecent();
                    }}
                    copy={copy}
                  />
                ) : null}
              </div>

              {inspectorOpen ? (
                <div className="md:col-span-12 xl:col-span-3">
                  <EvidenceInspector
                    sources={investigation?.brief?.sources ?? []}
                    selectedN={selectedSourceN}
                    onSelectN={setSelectedSourceN}
                    onClose={() => setInspectorOpen(false)}
                    copy={copy}
                  />
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </StaffWorkspaceShell>
  );
}
