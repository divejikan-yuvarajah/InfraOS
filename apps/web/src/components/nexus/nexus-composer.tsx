"use client";

import {
  ClockIcon,
  FolderKanbanIcon,
  Loader2Icon,
  PlayIcon,
  SquareIcon,
  SwordsIcon,
  XIcon,
} from "lucide-react";
import type { FormEvent } from "react";
import {
  NEXUS_QUESTION_MAX_LENGTH,
  type NexusInvestigationDto,
  type NexusStatus,
  type NexusSubject,
} from "@infraos/shared-types";

import { StatusBadge } from "@/components/common/status-badge";
import { fillNexusTemplate, type NexusMessages } from "@/lib/nexus/messages";

function statusVariant(status: NexusStatus): "info" | "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PARTIAL":
    case "INSUFFICIENT_EVIDENCE":
      return "warning";
    case "FAILED":
      return "danger";
    case "QUEUED":
    case "RUNNING":
      return "info";
    case "CANCELLED":
      return "neutral";
  }
}

function subjectSummary(subject: NexusSubject, copy: NexusMessages): string {
  if (subject.kind === "conflict") {
    return fillNexusTemplate(copy.composer.subjectLabelConflict, { id: subject.conflictId });
  }
  if (subject.kind === "project") {
    return fillNexusTemplate(copy.composer.subjectLabelProject, { id: subject.projectId });
  }
  return subject.text;
}

export function NexusComposer({
  question,
  onQuestionChange,
  lockedSubject,
  onClearSubject,
  starting,
  isRunning,
  cancelling,
  disabled,
  onStart,
  onCancel,
  recent,
  selectedId,
  onSelectRecent,
  copy,
}: {
  question: string;
  onQuestionChange: (value: string) => void;
  lockedSubject: { kind: "conflict"; conflictId: string } | { kind: "project"; projectId: string } | null;
  onClearSubject: () => void;
  starting: boolean;
  isRunning: boolean;
  cancelling: boolean;
  disabled?: boolean;
  onStart: () => void;
  onCancel: () => void;
  recent: readonly NexusInvestigationDto[];
  selectedId: string | null;
  onSelectRecent: (id: string) => void;
  copy: NexusMessages;
}) {
  const trimmedLen = question.trim().length;
  const canSubmit = !disabled && !starting && !isRunning && (Boolean(lockedSubject) || (trimmedLen > 0 && question.length <= NEXUS_QUESTION_MAX_LENGTH));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (canSubmit) onStart();
  };

  return (
    <section
      aria-label={copy.composer.heading}
      className="rounded-xl border border-border bg-surface p-4"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <form onSubmit={handleSubmit} className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-text">{copy.composer.heading}</h2>
            {!lockedSubject ? (
              <span className="font-mono text-xs tabular-nums text-text-muted">
                {fillNexusTemplate(copy.composer.charCount, {
                  count: question.length,
                  max: NEXUS_QUESTION_MAX_LENGTH,
                })}
              </span>
            ) : null}
          </div>

          {lockedSubject ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2.5">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-text">
                {lockedSubject.kind === "conflict" ? (
                  <SwordsIcon aria-hidden="true" className="size-4 text-text-secondary" />
                ) : (
                  <FolderKanbanIcon aria-hidden="true" className="size-4 text-text-secondary" />
                )}
                <span className="font-mono text-xs">
                  {lockedSubject.kind === "conflict"
                    ? fillNexusTemplate(copy.composer.subjectConflict, { id: lockedSubject.conflictId })
                    : fillNexusTemplate(copy.composer.subjectProject, { id: lockedSubject.projectId })}
                </span>
              </span>
              <button
                type="button"
                onClick={onClearSubject}
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-text-secondary hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
              >
                <XIcon aria-hidden="true" className="size-3.5" />
                <span>{copy.composer.clearSubject}</span>
              </button>
            </div>
          ) : (
            <textarea
              value={question}
              onChange={(e) => onQuestionChange(e.target.value)}
              maxLength={NEXUS_QUESTION_MAX_LENGTH}
              rows={2}
              disabled={disabled || starting || isRunning}
              placeholder={copy.composer.placeholder}
              aria-label={copy.composer.heading}
              className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-muted"
            />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {starting ? (
                <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin" />
              ) : (
                <PlayIcon aria-hidden="true" className="size-3.5" />
              )}
              <span>{starting ? copy.composer.starting : copy.composer.start}</span>
            </button>

            {isRunning ? (
              <button
                type="button"
                onClick={onCancel}
                disabled={cancelling}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 cursor-pointer"
              >
                <SquareIcon aria-hidden="true" className="size-3.5" />
                <span>{cancelling ? copy.composer.cancelling : copy.composer.cancel}</span>
              </button>
            ) : null}
          </div>
        </form>

        <div className="w-full border-t border-border pt-3 lg:w-72 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
            <ClockIcon aria-hidden="true" className="size-3.5" />
            <span>{copy.composer.recentHeading}</span>
          </div>
          {recent.length === 0 ? (
            <p className="text-xs text-text-muted">{copy.composer.recentEmpty}</p>
          ) : (
            <ul className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {recent.slice(0, 6).map((item) => {
                const active = item.id === selectedId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectRecent(item.id)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer ${
                        active
                          ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                          : "border-transparent bg-surface-muted/60 text-text-secondary hover:border-border hover:bg-surface-muted"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {subjectSummary(item.subject, copy)}
                      </span>
                      <StatusBadge
                        variant={statusVariant(item.status)}
                        size="sm"
                        label={copy.status[item.status]}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
