"use client";

import { PublicReleaseCard } from "@/components/projects/public-release-card";
import { LinkedDocumentsPanel } from "@/components/documents/linked-documents-panel";
import { ProjectAssetsCard } from "@/components/assets/project-assets-card";
import { OpenFinanceLink } from "@/components/finance/finance-links";
import { ProjectContractorsCard } from "@/components/contractors/project-contractors-card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { AlertTriangleIcon, ClipboardCheckIcon, DownloadIcon, FilePenIcon, GavelIcon, HardHatIcon, LandmarkIcon, MapIcon, MapPinIcon, PencilIcon } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { RecordMetric, RecordProgress, RecordSourceBadge } from "@/components/projects/record-ui";
import type { ProjectStatus } from "@infraos/shared-types";
import { projectStatusVisual } from "@/lib/design/semantic-colors";
import { ApiError } from "@/lib/api/client";
import { getAuthEpoch, getMemoryAccessToken, getMemorySession, subscribeAuth } from "@/lib/auth/state";
import { VerifiedProgressChip } from "@/components/inspections/inspection-integrations";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { fetchProject, transitionProject } from "@/lib/projects/api";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { dashboardStatusLabel } from "@/lib/projects/dashboard-view";
import { classifyEditError } from "@/lib/projects/edit-outcome";
import { fetchFinancialProgress } from "@/lib/projects/finance-api";
import { financeQueryKey, financialForBar } from "@/lib/projects/finance-summary";
import { getProjectCopy, projectReadMessage } from "@/lib/projects/messages";
import { geometrySummary, lkrBudgetLabel, projectCoreQueryKey, safeListReturn, utcDateLabel, utcStampLabel } from "@/lib/projects/overview-format";
import { getReviewCopy } from "@/lib/projects/review-messages";
import type { ProjectDetail, ProjectLocation } from "@/lib/projects/types";

import { ProjectRecordTabs } from "./project-record-tabs";

import "@/styles/site-plan-projects.css";

function useAuthPart(read: () => string, server: string): string {
  return useSyncExternalStore(subscribeAuth, read, () => server);
}

function FactsGrid({ facts }: { facts: { label: string; value: string; missing: string }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {facts.map((f) => (
        <div key={f.label}>
          <dt className="text-text-muted">{f.label}</dt>
          <dd className="text-text">{f.value || f.missing}</dd>
        </div>
      ))}
    </dl>
  );
}

function placeLine(location: ProjectLocation | null | undefined): string {
  if (!location) return "";
  const parts = [location.roadName, location.locality, location.district, location.province].filter((part) => part && part.trim());
  return parts.join(", ");
}

type TransitionAction = "SUBMIT" | "HOLD" | "RESUME" | "REOPEN";

function OverviewBody({
  project,
  copy,
  statusText,
  listQuery,
  pending,
  notice,
  reviewLabel,
  financial,
  onTransition,
}: {
  project: ProjectDetail;
  copy: ReturnType<typeof getProjectCopy>;
  statusText: string;
  listQuery: string | null;
  pending: boolean;
  notice: string | null;
  reviewLabel: string;
  financial: { value: number | null; withheld: boolean };
  onTransition: (action: TransitionAction, reason?: string) => void;
}) {
  const [reason, setReason] = useState("");
  const needsReason = Boolean(project.availableActions?.includes("HOLD") || project.availableActions?.includes("RESUME"));
  const gaps = project.submissionGaps ?? [];
  const canSubmit = Boolean(project.availableActions?.includes("SUBMIT")) && gaps.length === 0;
  const hasAction = canSubmit || needsReason || Boolean(project.availableActions?.includes("REOPEN"));
  const gapText = (gap: string) =>
    gap === "dates" ? copy.gapDates : gap === "geometry" ? copy.gapGeometry : gap === "location" ? copy.gapLocation : gap === "budget" ? copy.gapBudget : copy.gapIdentity;

  const physicalPct = typeof project.physicalProgress === "number" ? project.physicalProgress : null;
  const actionLink =
    "type-label inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted";
  const primaryLink =
    "type-label inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90";

  const handleExportDossier = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.projectCode || project.id}-dossier.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="project-overview-title" className="space-y-4 border-b border-border pb-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant="neutral" size="sm" label={copy.types[project.projectType as keyof typeof copy.types] ?? project.projectType} />
              <span className="text-sm text-text-secondary">{project.projectCode}</span>
              <StatusBadge variant={projectStatusVisual(project.status as ProjectStatus)} label={statusText} />
            </div>
            <h2 id="project-overview-title" className="type-page-title text-text">
              {project.title}
            </h2>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-sm text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <MapPinIcon className="size-4" aria-hidden="true" />
                <span>{placeLine(project.location) || copy.notProvided}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LandmarkIcon className="size-4" aria-hidden="true" />
                <span>
                  Lead Authority: <strong className="font-semibold text-text">{project.agencyCode ?? project.agencyId}</strong>
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HardHatIcon className="size-4" aria-hidden="true" />
                <span>
                  {copy.fieldManager}: <strong className="font-semibold text-text">{project.managerName?.trim() || copy.notProvided}</strong>
                </span>
              </span>
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link href="/roadsync/work-requests/new" className={actionLink}>
              <FilePenIcon className="size-4" aria-hidden="true" />
              <span>New Work Request</span>
            </Link>
            <Link href={`/projects/${project.id}/inspections`} className={actionLink}>
              <ClipboardCheckIcon className="size-4" aria-hidden="true" />
              <span>Inspections</span>
            </Link>
            <Link href="/roadsync/conflicts" className={actionLink}>
              <AlertTriangleIcon className="size-4" aria-hidden="true" />
              <span>RoadSync Conflicts</span>
            </Link>
            <Link href="/inframap" className={actionLink}>
              <MapIcon className="size-4" aria-hidden="true" />
              <span>View in InfraMap</span>
            </Link>
            <button type="button" onClick={handleExportDossier} className={actionLink}>
              <DownloadIcon className="size-4" aria-hidden="true" />
              <span>Export Dossier</span>
            </button>
            {project.canEditDraft ? (
              <Link
                className={primaryLink}
                href={`/projects/${project.id}/edit${listQuery ? `?list=${encodeURIComponent(listQuery)}` : ""}`}
              >
                <PencilIcon className="size-4" aria-hidden="true" />
                <span>{copy.editDraft}</span>
              </Link>
            ) : null}
            {project.availableReviewActions && project.availableReviewActions.length > 0 ? (
              <Link className={primaryLink} href={`/projects/${project.id}/review`}>
                <GavelIcon className="size-4" aria-hidden="true" />
                <span>{reviewLabel}</span>
              </Link>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <RecordMetric
            label={copy.physicalProgress}
            value={physicalPct === null ? undefined : `${physicalPct}%`}
            context={`Reported · Rev #${project.revision}`}
          />
          <RecordMetric label={copy.fieldGeometry} value={geometrySummary(project.geometry, copy.notProvided)} />
          <RecordMetric label="Status" value={statusText} />
          <RecordMetric
            label={copy.fieldEnd}
            value={utcDateLabel(project.plannedEndDate, copy.notProvided)}
            context={project.budget ? lkrBudgetLabel(project.budget.amountMinor, copy.notProvided) : undefined}
          />
        </div>

        <RecordProgress
          reportedPercent={physicalPct}
          label={copy.physicalProgress}
          reportedLabel="Reported progress"
        />
      </section>

      {/* Project Telemetry Comparison Chart (100% derived from stored project & finance records) */}
      {(() => {
        const telemetryRows: Array<{ metric: string; percent: number }> = [];
        if (physicalPct !== null) {
          telemetryRows.push({ metric: "Physical (Reported)", percent: Math.min(100, Math.max(0, physicalPct)) });
        }
        if (!financial.withheld && financial.value !== null) {
          telemetryRows.push({ metric: "Financial Disbursed", percent: Math.min(100, Math.max(0, financial.value)) });
        }
        if (project.startDate && project.plannedEndDate && project.updatedAt) {
          const start = new Date(project.startDate).getTime();
          const end = new Date(project.plannedEndDate).getTime();
          const asOf = new Date(project.updatedAt).getTime();
          if (Number.isFinite(start) && Number.isFinite(end) && Number.isFinite(asOf) && end > start) {
            const elapsed = Math.round(((asOf - start) / (end - start)) * 100);
            telemetryRows.push({ metric: "Schedule Elapsed", percent: Math.min(100, Math.max(0, elapsed)) });
          }
        }
        if (telemetryRows.length === 0) return null;
        return (
          <ChartCard
            title="Delivery vs. Financial & Schedule Telemetry (%)"
            description="Computed directly from recorded physical progress, stored disbursement percentage, and planned schedule dates"
          >
            <BarChart
              data={telemetryRows}
              xKey="metric"
              xLabel="Dimension"
              series={[{ key: "percent", label: "Percent (%)", color: "var(--chart-1)" }]}
              orientation="rows"
              ariaLabel="Project physical, financial, and schedule progress comparison"
              height={Math.max(150, telemetryRows.length * 46)}
              showLegend={false}
            />
          </ChartCard>
        );
      })()}

      {project.status === "DRAFT" ? <p className="spp-note" role="status">{copy.draftOverview}</p> : null}
      {project.status === "SUBMITTED" || project.status === "UNDER_REVIEW" ? <p className="spp-note" role="note">{copy.waitingReview}</p> : null}
      {project.status === "REJECTED" ? <p className="spp-note is-critical" role="note">{copy.rejectedNote}</p> : null}
      {project.reviewDecision?.reason ? (
        <p className="spp-note" role="status">
          <strong>{copy.decisionReason}:</strong> {project.reviewDecision.reason}
        </p>
      ) : null}

      <VerifiedProgressChip projectId={project.id} reported={project.physicalProgress} />

      <div className="spp-cols grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="spp-col lg:col-span-8 space-y-6">
          <section className="space-y-3 rounded-lg border border-border bg-surface p-4" aria-labelledby="project-description">
            <h3 id="project-description">{copy.sectionDescription}</h3>
            <p className="spp-prose">{project.description?.trim() ? project.description : copy.notProvided}</p>
          </section>
          <section className="space-y-3 rounded-lg border border-border bg-surface p-4" aria-labelledby="project-schedule">
            <h3 id="project-schedule">{copy.sectionSchedule}</h3>
            <FactsGrid
              facts={[
                { label: copy.fieldStart, value: utcDateLabel(project.startDate, ""), missing: copy.notProvided },
                { label: copy.fieldEnd, value: utcDateLabel(project.plannedEndDate, ""), missing: copy.notProvided },
                { label: copy.fieldActualEnd, value: utcDateLabel(project.actualEndDate, ""), missing: copy.notProvided },
                { label: copy.fieldUpdated, value: utcStampLabel(project.updatedAt, ""), missing: copy.notProvided },
              ]}
            />
          </section>
          <section className="space-y-3 rounded-lg border border-border bg-surface p-4" aria-labelledby="project-place">
            <h3 id="project-place">{copy.sectionPlace}</h3>
            <FactsGrid
              facts={[
                { label: copy.sectionPlace, value: placeLine(project.location), missing: copy.notProvided },
                { label: copy.fieldPlaceNote, value: project.location?.description?.trim() || "", missing: copy.notProvided },
                { label: copy.fieldGeometry, value: geometrySummary(project.geometry, ""), missing: copy.notProvided },
              ]}
            />
          </section>

          {/* Inter-Agency Coordination & Clearances (honest link — no fabricated gazetted refs) */}
          <section
            className="rounded-lg border border-border bg-surface p-5 space-y-3"
            aria-label="Inter-Agency Coordination and Clearances"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-text">
                  Inter-Agency Coordination &amp; Clearances
                </h3>
                <RecordSourceBadge label="RoadSync" />
              </div>
              <Link
                href="/roadsync/coordination"
                className="type-label text-link hover:underline"
              >
                Open Coordination Hub →
              </Link>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Utility clearances, joint work requests, and spatial conflict records for{" "}
              <span className="font-semibold text-text">{project.projectCode}</span> are managed in RoadSync.
              Check the conflict register before scheduling trenching or surface works.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/roadsync/conflicts"
                className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-text hover:border-status-selected-border"
              >
                Check Spatial Conflicts
              </Link>
              <Link
                href="/roadsync/work-requests"
                className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-text hover:border-status-selected-border"
              >
                RoadSync Work Requests
              </Link>
            </div>
          </section>

          <OpenFinanceLink projectId={project.id} />
          <ProjectContractorsCard projectId={project.id} projectLabel={`${project.projectCode} ${project.title}`} />
          <ProjectAssetsCard projectId={project.id} status={project.status} />
          <LinkedDocumentsPanel entity={{ type: "project", id: project.id, label: `${project.projectCode} ${project.title}` }} />
        </div>

        {/* RIGHT COLUMN: Coordination Links, Financial Snapshot, Lifecycle Controls */}
        <div className="spp-col lg:col-span-4 space-y-6">
          {/* Financial snapshot (recorded budget and finance summary only) */}
          <div className="rounded-lg border border-border bg-surface p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-text">
                  Financial Snapshot
                </h3>
              </div>
              <RecordSourceBadge label={financial.withheld ? "Restricted" : project.budget ? "Recorded" : "Not recorded"} />
            </div>

            {financial.withheld ? (
              <p className="text-xs text-text-secondary">Financial disbursement details are restricted for your role.</p>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-text-secondary">Approved Budget:</span>
                  <span className="font-bold text-text tabular-nums">
                    {project.budget ? lkrBudgetLabel(project.budget.amountMinor, copy.notProvided) : copy.notProvided}
                  </span>
                </div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-text-secondary">Disbursed (recorded):</span>
                  <span className="font-bold text-text tabular-nums">
                    {project.budget && financial.value !== null
                      ? lkrBudgetLabel(Math.round((project.budget.amountMinor * financial.value) / 100), copy.notProvided)
                      : copy.notProvided}
                  </span>
                </div>
                <RecordProgress
                  verifiedPercent={financial.value}
                  label="Financial disbursement"
                  verifiedLabel="Disbursed"
                />
                <div className="pt-2 border-t border-border flex justify-end">
                  <Link
                    href={`/projects/${project.id}/finance`}
                    className="type-label text-link hover:underline"
                  >
                    Open Finance Ledger →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {hasAction || gaps.length > 0 || notice ? (
            <section className="rounded-lg border border-border bg-surface p-4 spp-next" aria-labelledby="project-lifecycle">
              <h3 id="project-lifecycle">{copy.lifecycleTitle}</h3>
              <p className="spp-small">{copy.lifecycleNote}</p>
              {gaps.length > 0 ? (
                <div className="spp-gaps" role="status">
                  <p>{copy.submissionNeeds}</p>
                  <ul>
                    {gaps.map((gap) => (
                      <li key={gap}>{gapText(gap)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {notice ? <p className="spp-notice" role="alert">{notice}</p> : null}
              {needsReason ? (
                <div className="spp-field">
                  <label htmlFor="project-lifecycle-reason">{copy.reasonLabel}</label>
                  <input id="project-lifecycle-reason" className="spp-input" value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
                </div>
              ) : null}
              <div className="spp-actions">
                {canSubmit ? (
                  <button type="button" className="spp-btn is-primary" disabled={pending} onClick={() => onTransition("SUBMIT")}>
                    {pending ? copy.lifecycleWorking : copy.submitForReview}
                  </button>
                ) : null}
                {project.availableActions?.includes("HOLD") ? (
                  <button type="button" className="spp-btn" disabled={pending || reason.trim().length === 0} onClick={() => onTransition("HOLD", reason.trim())}>
                    {copy.holdProject}
                  </button>
                ) : null}
                {project.availableActions?.includes("RESUME") ? (
                  <button type="button" className="spp-btn" disabled={pending || reason.trim().length === 0} onClick={() => onTransition("RESUME", reason.trim())}>
                    {copy.resumeProject}
                  </button>
                ) : null}
                {project.availableActions?.includes("REOPEN") ? (
                  <button type="button" className="spp-btn" disabled={pending} onClick={() => onTransition("REOPEN")}>
                    {pending ? copy.lifecycleWorking : copy.reopenDraft}
                  </button>
                ) : null}
              </div>
            </section>
          ) : null}

          <section className="space-y-3 rounded-lg border border-border bg-surface p-4" aria-labelledby="project-progress">
            <h3 id="project-progress">{copy.sectionRecorded}</h3>
            <RecordProgress
              reportedPercent={typeof project.physicalProgress === "number" ? project.physicalProgress : null}
              verifiedPercent={financial.withheld ? null : financial.value}
              label={copy.sectionRecorded}
              reportedLabel={copy.physicalProgress}
              verifiedLabel={financial.withheld ? "Financial progress (restricted)" : "Financial progress"}
            />
            <p className="spp-small">{copy.progressNote}</p>
            <p className="spp-small">{copy.overviewOnly}</p>
          </section>

          {project.budget ? (
            <section className="space-y-3 rounded-lg border border-border bg-surface p-4" aria-labelledby="project-budget">
              <h3 id="project-budget">
                {copy.sectionBudget} <StatusBadge variant="warning" size="sm" label="Provisional" />
              </h3>
              <p className="spp-money">{lkrBudgetLabel(project.budget.amountMinor, copy.notProvided)}</p>
            </section>
          ) : null}

        </div>
      </div>
      <p className="spp-small">{copy.readOnly}</p>
    </div>
  );
}

export function ProjectOverviewClient({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const epoch = useAuthPart(() => String(getAuthEpoch()), "0");
  const userId = useAuthPart(() => getMemorySession()?.user.id ?? "", "");
  const roleKey = useAuthPart(() => getMemorySession()?.user.roleKey ?? "", "");
  const [locale] = useWorkspaceLocale();
  const copy = getProjectCopy(locale);
  const listQuery = searchParams.get("list");
  const back = safeListReturn(listQuery);
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const project = useQuery({
    queryKey: projectCoreQueryKey(epoch, userId, roleKey, id),
    queryFn: () => fetchProject(id),
    retry: false,
  });
  const finance = useQuery({
    queryKey: financeQueryKey(epoch, userId, roleKey, id),
    queryFn: () => fetchFinancialProgress(id),
    enabled: Boolean(project.data),
    retry: false,
  });
  const transition = useMutation({
    mutationFn: (input: { action: TransitionAction; reason?: string }) => {
      const revision = project.data?.revision;
      if (typeof revision !== "number") throw new ApiError("missing revision", 409, { code: "CONFLICT" });
      return transitionProject(id, { action: input.action, revision, reason: input.reason });
    },
    retry: false,
    onSuccess: (result) => {
      if (result.epoch !== getAuthEpoch() || result.token !== getMemoryAccessToken()) {
        setNotice(copy.lifecycleConflict);
        return;
      }
      const session = getMemorySession();
      queryClient.setQueryData(projectCoreQueryKey(String(result.epoch), session?.user.id ?? "", session?.user.roleKey ?? "", id), result.project);
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      setNotice(copy.lifecycleSaved);
    },
    onError: (error) => {
      const kind = classifyEditError(error);
      setNotice(kind === "conflict" ? copy.lifecycleConflict : kind === "invalid" ? copy.lifecycleBlocked : projectReadMessage(error instanceof ApiError ? error.status : 503, copy));
    },
  });
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const error = project.error instanceof ApiError
    ? projectReadMessage(project.error.status, copy)
    : project.error
      ? (offline ? copy.offline : copy.unavailable)
      : null;
  const financeStatus = finance.error ? (finance.error instanceof ApiError ? finance.error.status : 0) : null;
  const financial = financialForBar(finance.data?.summary, financeStatus);
  const dash = getDashboardCopy(locale);

  return (
    <StaffWorkspaceShell
      title={copy.overview}
      description={project.data?.projectCode}
      wide
      breadcrumbs={[
        { label: copy.breadcrumbProjects, href: back },
        { label: project.data?.projectCode ?? copy.overview },
      ]}
    >
      <ProjectRecordTabs id={id} roleKey={roleKey} copy={copy} />
      {project.isLoading ? (
        <div className="spp-cols" role="status" aria-busy="true" aria-label={copy.loadingProject}>
          <div className="mc-skel spp-skel" />
          <div className="mc-skel spp-skel" />
        </div>
      ) : null}
      {error ? (
        <div className="mc-alert is-critical" role="alert">
          <p>{error}</p>
          <button type="button" className="mc-btn" onClick={() => void project.refetch()}>{copy.retry}</button>
        </div>
      ) : null}
      {project.data ? (
        <>
          <OverviewBody
            project={project.data}
            copy={copy}
            statusText={dashboardStatusLabel(project.data.status, dash)}
            listQuery={listQuery}
            pending={transition.isPending}
            notice={notice}
            reviewLabel={getReviewCopy(locale).openReview}
            financial={financial}
            onTransition={(action, reason) => {
              setNotice(null);
              transition.mutate({ action, reason });
            }}
          />
          {roleKey !== "CONTRACTOR" && roleKey !== "INSPECTOR" && roleKey !== "CITIZEN" ? (
            <div className="mt-6">
              <PublicReleaseCard
                projectId={project.data.id}
                projectCode={project.data.projectCode}
                title={project.data.title}
              />
            </div>
          ) : null}
        </>
      ) : null}
    </StaffWorkspaceShell>
  );
}
