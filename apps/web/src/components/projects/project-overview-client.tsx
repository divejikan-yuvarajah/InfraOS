"use client";

import { PublicReleaseCard } from "@/components/projects/public-release-card";
import { LinkedDocumentsPanel } from "@/components/documents/linked-documents-panel";
import { ProjectAssetsCard } from "@/components/assets/project-assets-card";
import { ProjectContractorsCard } from "@/components/contractors/project-contractors-card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { canSeeNexusNav } from "@/components/auth/workspace-nav";
import { getNexusCopy } from "@/lib/nexus/messages";
import {
  AlertTriangleIcon,
  CalendarIcon,
  ChevronDownIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  FilePenIcon,
  GavelIcon,
  HardHatIcon,
  LandmarkIcon,
  MapIcon,
  MapPinIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SparklesIcon,
  WalletIcon,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { RecordSourceBadge } from "@/components/projects/record-ui";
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
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
      {facts.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-xs font-medium text-text-muted">{f.label}</dt>
          <dd className="mt-0.5 text-sm text-text break-words">{f.value || f.missing}</dd>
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
  roleKey,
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
  roleKey: string;
  copy: ReturnType<typeof getProjectCopy>;
  statusText: string;
  listQuery: string | null;
  pending: boolean;
  notice: string | null;
  reviewLabel: string;
  financial: { value: number | null; withheld: boolean };
  onTransition: (action: TransitionAction, reason?: string) => void;
}) {
  const [locale] = useWorkspaceLocale();
  const [reason, setReason] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [menuOpen]);

  const needsReason = Boolean(project.availableActions?.includes("HOLD") || project.availableActions?.includes("RESUME"));
  const gaps = project.submissionGaps ?? [];
  const canSubmit = Boolean(project.availableActions?.includes("SUBMIT")) && gaps.length === 0;
  const hasAction = canSubmit || needsReason || Boolean(project.availableActions?.includes("REOPEN"));
  const canCreateWorkRequest = roleKey !== "CONTRACTOR" && roleKey !== "INSPECTOR" && roleKey !== "CITIZEN";
  const gapText = (gap: string) =>
    gap === "dates" ? copy.gapDates : gap === "geometry" ? copy.gapGeometry : gap === "location" ? copy.gapLocation : gap === "budget" ? copy.gapBudget : copy.gapIdentity;

  const physicalPct = typeof project.physicalProgress === "number" ? project.physicalProgress : null;
  const financialPct = financial.withheld ? null : financial.value;

  // Explicit As-Of planned duration elapsed calculation (never uses updatedAt; distinguishes elapsed duration from delivery delay)
  const asOfIso = project.status === "COMPLETED" && project.actualEndDate ? project.actualEndDate.slice(0, 10) : todayIso;
  const asOfSourceLabel = project.status === "COMPLETED" && project.actualEndDate ? `Actual end ${asOfIso}` : `As-of ${asOfIso}`;
  let scheduleElapsedPct: number | null = null;
  let daysPastPlannedEnd: number | null = null;
  if (project.startDate && project.plannedEndDate) {
    const startMs = new Date(project.startDate).getTime();
    const endMs = new Date(project.plannedEndDate).getTime();
    const asOfMs = new Date(`${asOfIso}T00:00:00.000Z`).getTime();
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && Number.isFinite(asOfMs) && endMs > startMs) {
      scheduleElapsedPct = Math.max(0, Math.round(((asOfMs - startMs) / (endMs - startMs)) * 100));
      if (asOfMs > endMs) {
        daysPastPlannedEnd = Math.round((asOfMs - endMs) / 86_400_000);
      }
    }
  }
  const scheduleOverrun = scheduleElapsedPct !== null && scheduleElapsedPct > 100;
  const financialOverrun = financialPct !== null && financialPct > 100;

  const primaryLink =
    "inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors";
  const secondaryBtn =
    "inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text transition-colors cursor-pointer";

  const handleExportDossier = () => {
    setMenuOpen(false);
    const payload = {
      exportedAt: new Date().toISOString(),
      scope: "project_overview_authorized_fields",
      projectCode: project.projectCode,
      title: project.title,
      status: project.status,
      agencyCode: project.agencyCode ?? project.agencyId,
      managerName: project.managerName ?? null,
      startDate: project.startDate ?? null,
      plannedEndDate: project.plannedEndDate ?? null,
      actualEndDate: project.actualEndDate ?? null,
      physicalProgressReported: physicalPct,
      scheduleElapsedAsOf: { asOf: asOfIso, percent: scheduleElapsedPct },
      budgetApprovedMinor: financial.withheld ? "WITHHELD" : (project.budget?.amountMinor ?? null),
      financialDisbursedPercentProvisional: financial.withheld ? "WITHHELD" : financialPct,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.projectCode || project.id}-dossier.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const telemetryRows: Array<{ metric: string; percent: number }> = [];
  if (physicalPct !== null) telemetryRows.push({ metric: "Physical (Reported)", percent: physicalPct });
  if (financialPct !== null) telemetryRows.push({ metric: "Financial (Paid)", percent: financialPct });
  if (scheduleElapsedPct !== null) telemetryRows.push({ metric: "Schedule Elapsed", percent: scheduleElapsedPct });

  return (
    <div className="space-y-6">
      {/* TOP: Compact Project Identity Context Bar */}
      <section aria-labelledby="project-overview-title" className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold tracking-tight text-text-secondary bg-surface-muted px-2 py-0.5 rounded border border-border">
                {project.projectCode}
              </span>
              <StatusBadge variant={projectStatusVisual(project.status as ProjectStatus)} label={statusText} />
              <StatusBadge
                variant="neutral"
                size="sm"
                label={copy.types[project.projectType as keyof typeof copy.types] ?? project.projectType}
              />
              <span className="text-xs text-text-muted font-mono">Rev #{project.revision}</span>
            </div>
            <h1 id="project-overview-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
              {project.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <LandmarkIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                <span>Lead: <strong className="font-semibold text-text">{project.agencyCode ?? project.agencyId}</strong></span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HardHatIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                <span>{copy.fieldManager}: <strong className="font-semibold text-text">{project.managerName?.trim() || copy.notProvided}</strong></span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <CalendarIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                <span>
                  {utcDateLabel(project.startDate, "—")} → {utcDateLabel(project.plannedEndDate, "—")}
                </span>
              </span>
              {placeLine(project.location) ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                  <span className="truncate max-w-[260px]">{placeLine(project.location)}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* Single Primary Authorized Action + Consolidated Overflow Menu */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {project.availableReviewActions && project.availableReviewActions.length > 0 ? (
              <Link className={primaryLink} href={`/projects/${project.id}/review`}>
                <GavelIcon className="size-4" aria-hidden="true" />
                <span>{reviewLabel}</span>
              </Link>
            ) : project.canEditDraft ? (
              <Link
                className={primaryLink}
                href={`/projects/${project.id}/edit${listQuery ? `?list=${encodeURIComponent(listQuery)}` : ""}`}
              >
                <PencilIcon className="size-4" aria-hidden="true" />
                <span>{copy.editDraft}</span>
              </Link>
            ) : null}

            {canSeeNexusNav(roleKey) ? (
              <Link
                className={secondaryBtn}
                href={`/nexus?projectId=${encodeURIComponent(project.id)}`}
              >
                <SparklesIcon className="size-4" aria-hidden="true" />
                <span>{getNexusCopy(locale).entryPoint.investigateWithNexus}</span>
              </Link>
            ) : null}

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className={secondaryBtn}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                <span>More Actions</span>
                <ChevronDownIcon className="size-3.5" aria-hidden="true" />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 z-30 w-56 rounded-lg border border-border bg-surface py-1.5 shadow-lg"
                >
                  {canCreateWorkRequest ? (
                    <Link
                      role="menuitem"
                      href="/roadsync/work-requests/new"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text hover:bg-surface-muted"
                    >
                      <FilePenIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                      <span>New Work Request</span>
                    </Link>
                  ) : null}
                  <Link
                    role="menuitem"
                    href={`/projects/${project.id}/inspections`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text hover:bg-surface-muted"
                  >
                    <ClipboardCheckIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                    <span>Project Inspections</span>
                  </Link>
                  <Link
                    role="menuitem"
                    href="/roadsync/conflicts"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text hover:bg-surface-muted"
                  >
                    <AlertTriangleIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                    <span>RoadSync Conflicts</span>
                  </Link>
                  <Link
                    role="menuitem"
                    href="/inframap"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text hover:bg-surface-muted"
                  >
                    <MapIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                    <span>View in InfraMap</span>
                  </Link>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportDossier}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-text hover:bg-surface-muted cursor-pointer"
                  >
                    <DownloadIcon className="size-3.5 text-text-muted" aria-hidden="true" />
                    <span>Export Scoped Dossier (JSON)</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* SECOND ROW: 3-Column Delivery Signal Strip (No Geometry in KPI; No Duplicate Progress/Budget) */}
      <section aria-label="Delivery intelligence summary" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. Physical Progress: Reported vs Verified */}
        <div className="rounded-xl border border-border bg-surface p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-secondary">{copy.physicalProgress}</span>
            <StatusBadge variant="info" size="sm" label="Reported" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
              {physicalPct === null ? "—" : `${physicalPct}%`}
            </span>
            <span className="text-xs text-text-muted">contractor / agency reported</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
            <div
              className="h-full rounded-full bg-[var(--chart-1)] transition-all"
              style={{ width: `${Math.min(100, Math.max(0, physicalPct ?? 0))}%` }}
            />
          </div>
          <div className="pt-1">
            <VerifiedProgressChip projectId={project.id} reported={project.physicalProgress} />
          </div>
        </div>

        {/* 2. Financial Utilization (Single Consolidated Provisional Card) */}
        <div className="rounded-xl border border-border bg-surface p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-secondary">Financial Disbursement</span>
            <StatusBadge
              variant={financial.withheld ? "neutral" : financialOverrun ? "danger" : "warning"}
              size="sm"
              label={financial.withheld ? "Withheld" : financialOverrun ? "Over-budget" : "Provisional PAID"}
            />
          </div>
          {financial.withheld ? (
            <p className="text-xs text-text-secondary py-2">
              Financial figures are withheld for your role scope.
            </p>
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-bold tracking-tight font-mono tabular-nums ${financialOverrun ? "text-status-danger-fg" : "text-text"}`}>
                  {financialPct === null ? "—" : `${financialPct}%`}
                </span>
                <span className="text-xs text-text-muted">recorded paid</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
                <div
                  className={`h-full rounded-full transition-all ${financialOverrun ? "bg-status-danger-fg" : "bg-[var(--chart-2)]"}`}
                  style={{ width: `${Math.min(100, Math.max(0, financialPct ?? 0))}%` }}
                />
              </div>
              <p className="text-xs text-text-secondary font-mono tabular-nums">
                Approved: <strong className="text-text">{project.budget ? lkrBudgetLabel(project.budget.amountMinor, copy.notProvided) : copy.notProvided}</strong>
              </p>
            </>
          )}
        </div>

        {/* 3. Planned Duration Elapsed (Explicit As-Of Date; Distinguishes Elapsed Duration from Delivery Delay) */}
        <div className="rounded-xl border border-border bg-surface p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-secondary">Planned Duration Elapsed</span>
            <StatusBadge
              variant={scheduleElapsedPct === null ? "neutral" : scheduleOverrun ? "warning" : "info"}
              size="sm"
              label={
                scheduleElapsedPct === null
                  ? "Dates missing"
                  : scheduleOverrun
                    ? `Beyond planned +${scheduleElapsedPct - 100}%`
                    : asOfSourceLabel
              }
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-bold tracking-tight font-mono tabular-nums ${scheduleOverrun ? "text-status-warning-fg" : "text-text"}`}>
              {scheduleElapsedPct === null ? "—" : `${scheduleElapsedPct}%`}
            </span>
            <span className="text-xs text-text-muted">
              {scheduleElapsedPct === null
                ? "Set start & planned end dates"
                : daysPastPlannedEnd !== null
                  ? `${daysPastPlannedEnd}d past planned end · ${asOfSourceLabel}`
                  : asOfSourceLabel}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-all ${scheduleOverrun ? "bg-status-warning-fg" : "bg-[var(--chart-3)]"}`}
              style={{ width: `${Math.min(100, Math.max(0, scheduleElapsedPct ?? 0))}%` }}
            />
          </div>
          <p className="text-xs text-text-secondary font-mono tabular-nums">
            Planned end: <strong className="text-text">{utcDateLabel(project.plannedEndDate, copy.notProvided)}</strong>
            {project.status === "COMPLETED" && project.actualEndDate ? ` · Completed ${utcDateLabel(project.actualEndDate, "")}` : ""}
          </p>
        </div>
      </section>

      {/* Workflow Status Notices */}
      {project.status === "DRAFT" ? <p className="spp-note" role="status">{copy.draftOverview}</p> : null}
      {project.status === "SUBMITTED" || project.status === "UNDER_REVIEW" ? <p className="spp-note" role="note">{copy.waitingReview}</p> : null}
      {project.status === "REJECTED" ? <p className="spp-note is-critical" role="note">{copy.rejectedNote}</p> : null}
      {project.reviewDecision?.reason ? (
        <p className="spp-note" role="status">
          <strong>{copy.decisionReason}:</strong> {project.reviewDecision.reason}
        </p>
      ) : null}

      {/* MAIN ASYMMETRIC WORKSPACE (8 / 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 cols): Delivery Telemetry Chart, Scope/Schedule, Connected Infrastructure */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {telemetryRows.length > 0 ? (
            <ChartCard
              title="Delivery vs. Financial & Schedule Telemetry (%)"
              description={`Measured from stored project & finance records (${asOfSourceLabel}; financial disbursement is provisional recorded PAID; values >100% preserved).`}
            >
              <BarChart
                data={telemetryRows}
                xKey="metric"
                xLabel="Dimension"
                series={[{ key: "percent", label: "Percent (%)", color: "var(--chart-1)" }]}
                orientation="rows"
                ariaLabel="Project physical, financial, and schedule progress comparison"
                height={Math.max(170, telemetryRows.length * 52)}
                showLegend={false}
              />
            </ChartCard>
          ) : null}

          <section className="space-y-4 rounded-xl border border-border bg-surface p-5" aria-labelledby="project-description">
            <div className="flex items-center justify-between gap-2">
              <h2 id="project-description" className="text-base font-semibold text-text">{copy.sectionDescription} &amp; {copy.sectionSchedule}</h2>
              <RecordSourceBadge label="ProjectTrace" />
            </div>
            <p className="text-sm text-text-secondary leading-relaxed">
              {project.description?.trim() ? project.description : copy.notProvided}
            </p>
            <div className="pt-3 border-t border-border">
              <FactsGrid
                facts={[
                  { label: copy.fieldStart, value: utcDateLabel(project.startDate, ""), missing: copy.notProvided },
                  { label: copy.fieldEnd, value: utcDateLabel(project.plannedEndDate, ""), missing: copy.notProvided },
                  { label: copy.fieldActualEnd, value: utcDateLabel(project.actualEndDate, ""), missing: copy.notProvided },
                  { label: copy.fieldUpdated, value: utcStampLabel(project.updatedAt, ""), missing: copy.notProvided },
                ]}
              />
            </div>
          </section>

          {/* Connected Infrastructure Records */}
          <section
            className="rounded-xl border border-border bg-surface p-5 space-y-3"
            aria-label="Inter-Agency Coordination and Clearances"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-text">
                  Inter-Agency Coordination &amp; Clearances
                </h2>
                <RecordSourceBadge label="RoadSync" />
              </div>
              <Link href="/roadsync/coordination" className="type-label text-link hover:underline">
                Open Coordination Hub →
              </Link>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Utility clearances, joint work requests, and spatial conflict records for{" "}
              <span className="font-mono font-semibold text-text">{project.projectCode}</span> are tracked in RoadSync.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/roadsync/conflicts"
                className="inline-flex min-h-[38px] items-center rounded-md border border-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-text hover:border-border-strong"
              >
                Check Spatial Conflicts
              </Link>
              <Link
                href="/roadsync/work-requests"
                className="inline-flex min-h-[38px] items-center rounded-md border border-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-text hover:border-border-strong"
              >
                RoadSync Work Requests
              </Link>
            </div>
          </section>

          <ProjectContractorsCard projectId={project.id} projectLabel={`${project.projectCode} ${project.title}`} />
          <ProjectAssetsCard projectId={project.id} status={project.status} />
          <LinkedDocumentsPanel entity={{ type: "project", id: project.id, label: `${project.projectCode} ${project.title}` }} />
        </div>

        {/* RIGHT COLUMN (4 cols): Lifecycle Controls, Location/Geometry Evidence, Finance Ledger Shortcut */}
        <div className="lg:col-span-4 space-y-5 min-w-0">
          {hasAction || gaps.length > 0 || notice ? (
            <section className="rounded-xl border border-border bg-surface p-5 spp-next" aria-labelledby="project-lifecycle">
              <h2 id="project-lifecycle" className="text-sm font-semibold text-text">{copy.lifecycleTitle}</h2>
              <p className="spp-small mt-1">{copy.lifecycleNote}</p>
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

          {/* Location & Spatial Evidence (Technical Geometry Metadata Demoted Here) */}
          <section className="space-y-3 rounded-xl border border-border bg-surface p-5" aria-labelledby="project-place">
            <div className="flex items-center justify-between gap-2">
              <h2 id="project-place" className="text-sm font-semibold text-text">{copy.sectionPlace} &amp; Spatial Evidence</h2>
              <Link href="/inframap" className="text-xs font-medium text-link hover:underline">
                InfraMap →
              </Link>
            </div>
            <FactsGrid
              facts={[
                { label: copy.sectionPlace, value: placeLine(project.location), missing: copy.notProvided },
                { label: copy.fieldPlaceNote, value: project.location?.description?.trim() || "", missing: copy.notProvided },
                { label: copy.fieldGeometry, value: geometrySummary(project.geometry, ""), missing: copy.notProvided },
              ]}
            />
          </section>

          {/* Concise Finance Ledger Navigation */}
          {!financial.withheld ? (
            <section className="rounded-xl border border-border bg-surface p-5 space-y-2.5" aria-label="Project finance ledger">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-text inline-flex items-center gap-1.5">
                  <WalletIcon className="size-4 text-text-muted" aria-hidden="true" />
                  <span>Finance Ledger</span>
                </h2>
                <RecordSourceBadge label="Provisional" />
              </div>
              <p className="text-xs text-text-secondary">
                Inspect approved budget revisions, submitted expenses, and maker-checker payment records for this project.
              </p>
              <Link href={`/projects/${project.id}/finance`} className="inline-flex text-xs font-semibold text-link hover:underline">
                Open Project Finance Ledger →
              </Link>
            </section>
          ) : null}
        </div>
      </div>

      <p className="text-xs text-text-muted">{copy.readOnly}</p>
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
      title={project.data?.title ?? copy.overview}
      description={project.data?.projectCode}
      wide
      hidePageHeader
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
            roleKey={roleKey}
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
