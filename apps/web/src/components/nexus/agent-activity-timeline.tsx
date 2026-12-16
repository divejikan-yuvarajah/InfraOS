"use client";

import {
  AlertTriangleIcon,
  BanIcon,
  CheckCircle2Icon,
  HelpCircleIcon,
  MinusCircleIcon,
  PlayCircleIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "lucide-react";
import type { NexusAgentKey, NexusEvent, NexusEventStatus } from "@infraos/shared-types";

import { fillNexusTemplate, type NexusMessages } from "@/lib/nexus/messages";

const AGENT_LANE_ORDER: readonly NexusAgentKey[] = [
  "supervisor",
  "spatial",
  "schedule",
  "finance",
  "risk",
  "evidence",
  "scenario",
  "validator",
  "synthesizer",
];

function eventStatusMeta(status: NexusEventStatus) {
  switch (status) {
    case "OK":
      return {
        Icon: CheckCircle2Icon,
        cls: "text-[var(--status-success-fg)]",
        badgeCls:
          "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]",
      };
    case "DENIED":
      return {
        Icon: BanIcon,
        cls: "text-[var(--status-warning-fg)]",
        badgeCls:
          "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]",
      };
    case "ERROR":
    case "UNAVAILABLE":
      return {
        Icon: AlertTriangleIcon,
        cls: "text-[var(--status-danger-fg)]",
        badgeCls:
          "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
      };
    case "NOT_FOUND":
      return {
        Icon: HelpCircleIcon,
        cls: "text-[var(--status-neutral-fg)]",
        badgeCls:
          "border-[var(--status-neutral-border)] bg-[var(--status-neutral-bg)] text-[var(--status-neutral-fg)]",
      };
    case "SKIPPED":
      return {
        Icon: MinusCircleIcon,
        cls: "text-[var(--status-neutral-fg)]",
        badgeCls:
          "border-[var(--status-neutral-border)] bg-[var(--status-neutral-bg)] text-[var(--status-neutral-fg)]",
      };
  }
}

function formatEventDescription(ev: NexusEvent, copy: NexusMessages): string {
  const params = ev.params ?? {};

  if (ev.kind === "RETRIEVAL") {
    const subQuestion = Number(params.subQuestion ?? params.index ?? 1);
    const hits = Number(params.hits ?? 0);
    const kept = Number(params.kept ?? 0);
    const dropped = Number(params.injectionDropped ?? 0);
    if (dropped > 0) {
      return fillNexusTemplate(copy.timeline.retrievalWithInjection, {
        subQuestion,
        hits,
        kept,
        dropped,
      });
    }
    return fillNexusTemplate(copy.timeline.retrievalLine, { subQuestion, hits, kept });
  }

  if (ev.kind === "GRADE") {
    const covered = Number(params.covered ?? 0);
    const total = Number(params.total ?? 0);
    return fillNexusTemplate(copy.timeline.gradeLine, { covered, total });
  }

  if (ev.kind === "VALIDATION") {
    const kept = Number(params.kept ?? 0);
    const dropped = Number(params.dropped ?? 0);
    return fillNexusTemplate(copy.timeline.validationLine, { kept, dropped });
  }

  if (ev.kind === "TOOL_CALL") {
    if (ev.tool && ev.tool in copy.tools) {
      return copy.tools[ev.tool as keyof typeof copy.tools];
    }
    return ev.tool ? ev.tool.replace(/_/g, " ") : copy.timeline.toolCallFallback;
  }

  if (ev.kind === "AGENT_START") return copy.timeline.agentStarted;
  if (ev.kind === "AGENT_END") {
    return ev.status === "SKIPPED" ? copy.timeline.agentSkipped : copy.timeline.agentFinished;
  }
  if (ev.kind === "ERROR") return copy.timeline.agentError;

  return copy.timeline.toolCallFallback;
}

function EventKindGlyph({ kind }: { kind: NexusEvent["kind"] }) {
  if (kind === "RETRIEVAL") return <SearchIcon aria-hidden="true" className="size-3.5 text-text-muted" />;
  if (kind === "VALIDATION") return <ShieldCheckIcon aria-hidden="true" className="size-3.5 text-text-muted" />;
  if (kind === "AGENT_START") return <PlayCircleIcon aria-hidden="true" className="size-3.5 text-text-muted" />;
  return null;
}

export function AgentActivityTimeline({
  events,
  hasInvestigation,
  copy,
}: {
  events: readonly NexusEvent[];
  hasInvestigation: boolean;
  copy: NexusMessages;
}) {
  const byAgent = new Map<NexusAgentKey, NexusEvent[]>();
  const sorted = [...events].sort((a, b) => a.seq - b.seq);
  for (const ev of sorted) {
    const list = byAgent.get(ev.agent) ?? [];
    list.push(ev);
    byAgent.set(ev.agent, list);
  }

  const activeLanes = AGENT_LANE_ORDER.filter((agent) => (byAgent.get(agent)?.length ?? 0) > 0);

  return (
    <section
      aria-label={copy.timeline.heading}
      aria-live="polite"
      className="flex flex-col rounded-xl border border-border bg-surface"
    >
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-text">{copy.timeline.heading}</h2>
        <span className="font-mono text-xs tabular-nums text-text-muted">
          {events.length}
        </span>
      </header>

      <div className="p-4">
        {!hasInvestigation ? (
          <p className="text-xs text-text-muted">{copy.timeline.empty}</p>
        ) : activeLanes.length === 0 ? (
          <p className="text-xs text-text-muted">{copy.timeline.noEventsYet}</p>
        ) : (
          <div className="space-y-3">
            {activeLanes.map((agent) => {
              const laneEvents = byAgent.get(agent) ?? [];
              const lastEv = laneEvents[laneEvents.length - 1]!;
              const laneMeta = eventStatusMeta(lastEv.status);
              return (
                <div
                  key={agent}
                  data-agent-lane={agent}
                  className="rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text">
                      {copy.agents[agent]}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${laneMeta.badgeCls}`}
                    >
                      <laneMeta.Icon aria-hidden="true" className="size-3" />
                      <span>{copy.eventStatus[lastEv.status]}</span>
                    </span>
                  </div>

                  <ol className="space-y-1.5">
                    {laneEvents.map((ev) => {
                      const meta = eventStatusMeta(ev.status);
                      return (
                        <li
                          key={`${ev.seq}-${ev.agent}-${ev.kind}`}
                          data-event-status={ev.status}
                          className="flex items-start justify-between gap-2 rounded-md bg-surface px-2.5 py-1.5 text-xs border border-border/70"
                        >
                          <div className="flex min-w-0 items-start gap-1.5">
                            <meta.Icon
                              aria-hidden="true"
                              className={`mt-0.5 size-3.5 shrink-0 ${meta.cls}`}
                            />
                            <EventKindGlyph kind={ev.kind} />
                            <div className="min-w-0">
                              <span className="font-medium text-text">
                                {formatEventDescription(ev, copy)}
                              </span>
                              <span className="ml-1.5 text-[11px] text-text-muted">
                                ({copy.eventStatus[ev.status]})
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-text-muted">
                            {ev.factCount !== undefined && ev.factCount > 0 ? (
                              <span>
                                {fillNexusTemplate(copy.timeline.factsCount, { count: ev.factCount })}
                              </span>
                            ) : null}
                            {ev.durationMs > 0 ? (
                              <span>
                                {fillNexusTemplate(copy.timeline.durationMs, { ms: ev.durationMs })}
                              </span>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
