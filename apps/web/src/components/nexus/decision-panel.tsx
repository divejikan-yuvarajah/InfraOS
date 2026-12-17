"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClockIcon,
  ExternalLinkIcon,
  InfoIcon,
  Loader2Icon,
  LockIcon,
  XCircleIcon,
} from "lucide-react";
import { Dialog } from "radix-ui";
import type {
  NexusAlternative,
  NexusDecision,
  NexusInvestigationDto,
} from "@infraos/shared-types";

import { ApiError } from "@/lib/api/client";
import { recordDecision } from "@/lib/nexus/api";
import { fillNexusTemplate, type NexusMessages } from "@/lib/nexus/messages";
import {
  DISMISS_REASONS,
  handoffRouteFor,
  stashHandoff,
  type DismissReason,
  type Handoff,
} from "@/lib/roadsync/advisor";

export type HandoffActionItem = {
  target: Handoff["target"];
  href: string;
  draftCount: number;
};

/**
 * Pure helper: builds navigable RoadSync handoff actions strictly from the API response.
 * Returns [] if no handoff was returned or if non-simulator handoff has 0 eligible drafts.
 */
export function buildHandoffActions(
  handoff: Handoff | null | undefined,
  conflictId: string | null,
): HandoffActionItem[] {
  if (!handoff || !conflictId) return [];
  if (handoff.target !== "simulator" && handoff.drafts.length === 0) return [];
  return [
    {
      target: handoff.target,
      href: handoffRouteFor(handoff.target, conflictId),
      draftCount: handoff.drafts.length,
    },
  ];
}

export function DecisionPanel({
  investigation,
  onDecisionRecorded,
  copy,
  initialHandoff = null,
}: {
  investigation: NexusInvestigationDto;
  onDecisionRecorded: (decision: NexusDecision) => void;
  copy: NexusMessages;
  initialHandoff?: Handoff | null;
}) {
  const router = useRouter();
  const alternatives: readonly NexusAlternative[] = investigation.brief?.alternatives ?? [];
  const defaultAlt =
    investigation.brief?.recommendation?.alternativeKey ??
    alternatives[0]?.key ??
    undefined;

  const [selectedAltKey, setSelectedAltKey] = useState<"A" | "B" | "C" | undefined>(defaultAlt);
  const [reasonCode, setReasonCode] = useState<DismissReason | "">("");
  const [pendingAction, setPendingAction] = useState<"accept" | "reject" | "defer" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [recorded, setRecorded] = useState<NexusDecision | null>(investigation.decision ?? null);
  const [handoff, setHandoff] = useState<Handoff | null>(initialHandoff);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);

  const effectiveDecision = investigation.decision ?? recorded;
  const conflictId =
    investigation.subject.kind === "conflict" ? investigation.subject.conflictId : null;
  const selectedAlt = selectedAltKey
    ? alternatives.find((a) => a.key === selectedAltKey)
    : undefined;

  const isDisabled = Boolean(effectiveDecision) || submitting;
  const willHandoff = Boolean(
    pendingAction === "accept" && selectedAlt?.planKey && conflictId,
  );
  const handoffActions = buildHandoffActions(handoff, conflictId);

  const handleConfirm = async () => {
    if (!pendingAction || isDisabled) return;
    setSubmitting(true);
    setErrorMessage(null);
    setIsForbidden(false);

    try {
      const res = await recordDecision(
        investigation.id,
        {
          action: pendingAction,
          ...(pendingAction === "accept" && selectedAltKey ? { alternativeKey: selectedAltKey } : {}),
          ...(reasonCode ? { reasonCode } : {}),
        },
        pendingAction === "accept" && selectedAlt?.planKey ? "coordination" : undefined,
      );
      setRecorded(res.decision);
      setHandoff(res.handoff ?? null);
      setPendingAction(null);
      onDecisionRecorded(res.decision);
    } catch (err: unknown) {
      setPendingAction(null);
      if (err instanceof ApiError && err.status === 403) {
        setIsForbidden(true);
        setErrorMessage(copy.decision.forbiddenError);
      } else if (err instanceof ApiError && err.status === 409) {
        setErrorMessage(copy.decision.conflictError);
      } else {
        setErrorMessage(copy.decision.genericError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenHandoff = (action: HandoffActionItem) => {
    if (!handoff || !conflictId) return;
    stashHandoff(handoff, conflictId);
    router.push(handoffRouteFor(action.target, conflictId));
  };

  return (
    <section
      aria-label={copy.decision.heading}
      className="rounded-xl border border-border bg-surface p-4 space-y-4"
    >
      <header className="border-b border-border pb-3">
        <h2 className="text-sm font-semibold text-text">{copy.decision.heading}</h2>
        <p className="mt-1 text-xs text-text-secondary">{copy.decision.subtitle}</p>
      </header>

      {/* Recorded decision banner */}
      {effectiveDecision ? (
        <div
          role="status"
          data-decision-recorded={effectiveDecision.action}
          className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-xs text-[var(--status-success-fg)] space-y-1"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{copy.decision.recordedHeading}</span>
          </div>
          <p>
            {effectiveDecision.alternativeKey
              ? fillNexusTemplate(copy.decision.recordedWithAlt, {
                  action: copy.decision.actions[effectiveDecision.action],
                  key: effectiveDecision.alternativeKey,
                  at: effectiveDecision.at,
                })
              : fillNexusTemplate(copy.decision.recordedSummary, {
                  action: copy.decision.actions[effectiveDecision.action],
                  at: effectiveDecision.at,
                })}
          </p>
          {effectiveDecision.reasonCode ? (
            <p>
              {fillNexusTemplate(copy.decision.recordedReason, {
                reason:
                  effectiveDecision.reasonCode in copy.decision.reasons
                    ? copy.decision.reasons[
                        effectiveDecision.reasonCode as keyof typeof copy.decision.reasons
                      ]
                    : effectiveDecision.reasonCode,
              })}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Error banner (403 plain no-permission message or 409 / generic) */}
      {errorMessage ? (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
            isForbidden
              ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
              : "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]"
          }`}
        >
          {isForbidden ? (
            <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : (
            <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          )}
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Controls (disabled once decision recorded or while submitting) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {alternatives.length > 0 ? (
          <div className="space-y-1.5">
            <label
              htmlFor={`nexus-alt-${investigation.id}`}
              className="block text-xs font-medium text-text-secondary"
            >
              {copy.decision.selectAlternativeLabel}
            </label>
            <select
              id={`nexus-alt-${investigation.id}`}
              value={selectedAltKey ?? ""}
              disabled={isDisabled}
              onChange={(e) =>
                setSelectedAltKey((e.target.value || undefined) as "A" | "B" | "C" | undefined)
              }
              className="w-full min-h-9 rounded-md border border-border bg-surface px-2.5 text-xs text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-muted"
            >
              {alternatives.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.key} — {a.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label
            htmlFor={`nexus-reason-${investigation.id}`}
            className="block text-xs font-medium text-text-secondary"
          >
            {copy.decision.reasonLabel}
          </label>
          <select
            id={`nexus-reason-${investigation.id}`}
            value={reasonCode}
            disabled={isDisabled}
            onChange={(e) => setReasonCode(e.target.value as DismissReason | "")}
            className="w-full min-h-9 rounded-md border border-border bg-surface px-2.5 text-xs text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-muted"
          >
            <option value="">{copy.decision.reasonPlaceholder}</option>
            {DISMISS_REASONS.map((code) => (
              <option key={code} value={code}>
                {copy.decision.reasons[code]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Contextual note for Option A (keep current) or non-actionable foreign-agency option */}
      {!effectiveDecision && selectedAlt && !selectedAlt.planKey && selectedAlt.key === "A" ? (
        <p className="flex items-start gap-1.5 rounded-md border border-border bg-surface-muted/50 px-3 py-2 text-xs text-text-secondary">
          <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{copy.decision.keepCurrentNote}</span>
        </p>
      ) : null}

      {!effectiveDecision && selectedAlt && !selectedAlt.actionable ? (
        <p className="flex items-start gap-1.5 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-xs text-[var(--status-warning-fg)]">
          <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{copy.decision.nonActionableWarning}</span>
        </p>
      ) : null}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setPendingAction("accept")}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {submitting ? (
            <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin" />
          ) : (
            <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
          )}
          <span>{submitting ? copy.decision.submitting : copy.decision.accept}</span>
        </button>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setPendingAction("defer")}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <ClockIcon aria-hidden="true" className="size-3.5" />
          <span>{copy.decision.defer}</span>
        </button>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setPendingAction("reject")}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--status-danger-border)] bg-surface px-3 text-xs font-semibold text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <XCircleIcon aria-hidden="true" className="size-3.5" />
          <span>{copy.decision.reject}</span>
        </button>
      </div>

      {/* Returned RoadSync handoff drafts (strictly from API response) */}
      {handoff ? (
        <div
          data-slot="nexus-handoff-drafts"
          className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-bg)] p-3.5 space-y-2.5 text-xs text-[var(--status-info-fg)]"
        >
          <p className="font-semibold">{copy.decision.handoffHeading}</p>
          <p>{copy.decision.handoffSubnote}</p>
          {handoffActions.length === 0 ? (
            <p className="text-[var(--status-warning-fg)]">{copy.decision.noEligibleDrafts}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {handoffActions.map((act) => {
                const label =
                  act.target === "coordination"
                    ? fillNexusTemplate(
                        act.draftCount === 1
                          ? copy.decision.openCoordination
                          : copy.decision.openCoordinationPlural,
                        { count: act.draftCount },
                      )
                    : act.target === "resolution"
                      ? copy.decision.openResolution
                      : copy.decision.openSimulator;
                return (
                  <button
                    key={act.target}
                    type="button"
                    onClick={() => handleOpenHandoff(act)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--status-info-border)] bg-surface px-3 text-xs font-semibold text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
                  >
                    <span>{label}</span>
                    <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Accessible Confirmation Dialog (Radix UI focus trap) */}
      <Dialog.Root
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setPendingAction(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-text/40 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-surface p-5 shadow-lg space-y-4">
            <Dialog.Title className="text-sm font-semibold text-text">
              {copy.decision.confirmTitle}
            </Dialog.Title>
            <Dialog.Description className="text-xs leading-relaxed text-text-secondary">
              {willHandoff
                ? copy.decision.confirmAcceptWithHandoff
                : fillNexusTemplate(copy.decision.confirmBody, {
                    action: pendingAction ? copy.decision.actions[pendingAction] : "",
                  })}
            </Dialog.Description>
            <div className="flex items-center justify-end gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  disabled={submitting}
                  className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                >
                  {copy.decision.cancelButton}
                </button>
              </Dialog.Close>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirm()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin" />
                ) : null}
                <span>{copy.decision.confirmButton}</span>
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
