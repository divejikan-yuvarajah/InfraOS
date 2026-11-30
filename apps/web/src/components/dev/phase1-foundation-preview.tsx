"use client";

import { ChevronRightIcon, DownloadIcon, PlusIcon } from "lucide-react";

import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import {
  ConflictSeverityBadge,
  ConflictStatusBadge,
  ProjectStatusBadge,
  StatusBadge,
  WorkStatusBadge,
} from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MIXED_SCRIPT_SAMPLES } from "@/lib/design/design-tokens";

const SYNTHETIC_PROJECTS = [
  {
    name: "Colombo–Kandy Corridor Resurfacing (Segment B)",
    agency: "Road Development Authority",
    status: "ACTIVE" as const,
    budget: "LKR 48.2M (provisional)",
  },
  {
    name: "Kelani Valley Water Main Replacement",
    agency: "National Water Supply & Drainage Board",
    status: "UNDER_REVIEW" as const,
    budget: "LKR 22.5M (provisional)",
  },
  {
    name: "Galle Coastal Substation Upgrade",
    agency: "Ceylon Electricity Board",
    status: "DELAYED" as const,
    budget: "LKR 61.0M (provisional)",
  },
  {
    name: "Matara Drainage Culvert Rehabilitation",
    agency: "Urban Development Authority",
    status: "APPROVED" as const,
    budget: "LKR 14.8M (provisional)",
  },
] as const;

const SWATCHES = [
  { name: "Background", token: "--background", className: "bg-background text-text" },
  { name: "Surface", token: "--surface", className: "bg-surface text-text" },
  { name: "Surface muted", token: "--surface-muted", className: "bg-surface-muted text-text" },
  { name: "Primary accent", token: "--primary", className: "bg-primary text-primary-foreground" },
  { name: "Success", token: "--status-success-*", className: "bg-status-success-bg text-status-success-fg border-status-success-border" },
  { name: "Warning", token: "--status-warning-*", className: "bg-status-warning-bg text-status-warning-fg border-status-warning-border" },
  { name: "Danger", token: "--status-danger-*", className: "bg-status-danger-bg text-status-danger-fg border-status-danger-border" },
  { name: "Info", token: "--status-info-*", className: "bg-status-info-bg text-status-info-fg border-status-info-border" },
  { name: "Neutral", token: "--status-neutral-*", className: "bg-status-neutral-bg text-status-neutral-fg border-status-neutral-border" },
] as const;

export function Phase1FoundationPreview() {
  return (
    <main className="min-h-screen bg-background text-text">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="Development preview"
          breadcrumbs={
            <>
              <span>Design system</span>
              <ChevronRightIcon aria-hidden="true" className="size-3.5 text-text-muted" />
              <span className="text-text-secondary">Phase 1 foundation</span>
            </>
          }
          title="INFRAOS Design Foundation"
          description="Synthetic demo data for verifying colour tokens, typography, spacing, and reusable primitives across desktop (1280px) and mobile (390px) viewports."
          actions={
            <>
              <Button type="button" variant="outline">
                <DownloadIcon aria-hidden="true" />
                Export summary
              </Button>
              <Button type="button">
                <PlusIcon aria-hidden="true" />
                New coordination request
              </Button>
            </>
          }
        />

        <Section
          id="kpi-cards"
          title="Key metrics (KpiCard)"
          description="Ready, delta, loading, and honest unavailable states using tabular numerals."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Active corridor works"
              value="24"
              delta={{ value: "+3 this month", tone: "positive" }}
              helperText="Synthetic demo count"
            />
            <KpiCard
              label="Open schedule conflicts"
              value="7"
              delta={{ value: "+2 flagged", tone: "negative" }}
              helperText="Across 3 agencies"
            />
            <KpiCard
              label="Pending inspections"
              loading
            />
            <KpiCard
              label="Treasury disbursement feed"
              unavailable
              unavailableReason="External treasury summary is currently unavailable."
            />
          </div>
        </Section>

        <Section
          id="status-badges"
          title="Status badges (StatusBadge)"
          description="Five canonical variants paired with Lucide icons, plus backward-compatible domain badges."
        >
          <div className="space-y-4 rounded-lg border border-border bg-surface p-5">
            <div className="space-y-2">
              <p className="type-label text-text-secondary">Canonical variants (md)</p>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant="success" label="Approved" />
                <StatusBadge variant="warning" label="Pending review" />
                <StatusBadge variant="danger" label="Delayed" />
                <StatusBadge variant="info" label="In progress" />
                <StatusBadge variant="neutral" label="Draft" />
              </div>
            </div>

            <div className="space-y-2">
              <p className="type-label text-text-secondary">Compact size (sm)</p>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant="success" label="Verified" size="sm" />
                <StatusBadge variant="warning" label="Under review" size="sm" />
                <StatusBadge variant="danger" label="Blocked" size="sm" />
                <StatusBadge variant="info" label="Planned" size="sm" />
                <StatusBadge variant="neutral" label="Unavailable" size="sm" />
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="type-label text-text-secondary">Domain wrappers (backward compatible)</p>
              <div className="flex flex-wrap items-center gap-2">
                <ProjectStatusBadge status="APPROVED" />
                <ProjectStatusBadge status="UNDER_REVIEW" />
                <ProjectStatusBadge status="DELAYED" />
                <WorkStatusBadge status="PLANNED" />
                <ConflictStatusBadge status="OPEN" />
                <ConflictSeverityBadge severity="HIGH" />
              </div>
            </div>
          </div>
        </Section>

        <Section
          id="projects-table"
          title="Recent coordination records"
          description="Section primitive with an optional View all link and 13px minimum table typography."
          actionHref="/dev/foundation#projects-table"
          actionLabel="View all"
        >
          <div className="rounded-lg border border-border bg-surface">
            <Table className="text-[0.8125rem]">
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Project</TableHead>
                  <TableHead className="px-4">Agency</TableHead>
                  <TableHead className="px-4">Status</TableHead>
                  <TableHead className="px-4 text-right">Budget</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SYNTHETIC_PROJECTS.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell className="px-4 font-medium text-text">
                      {row.name}
                    </TableCell>
                    <TableCell className="px-4 text-text-secondary">
                      {row.agency}
                    </TableCell>
                    <TableCell className="px-4">
                      <ProjectStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="type-tabular-nums px-4 text-right text-text-secondary">
                      {row.budget}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Section>

        <Section
          id="tokens-and-type"
          title="Tokens, typography & multilingual scripts"
          description="Consolidated tokens from tokens.css with Sinhala and Tamil font fallbacks."
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-border bg-surface p-5">
              <p className="type-label text-text-secondary">Colour swatches</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SWATCHES.map((swatch) => (
                  <div
                    key={swatch.name}
                    className={`rounded-md border border-border p-3 ${swatch.className}`}
                  >
                    <p className="type-label">{swatch.name}</p>
                    <p className="type-caption opacity-80">{swatch.token}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-border bg-surface p-5">
              <p className="type-label text-text-secondary">Type scale & script fallbacks</p>
              <div className="space-y-2">
                <p className="type-eyebrow">Eyebrow · 12px uppercase</p>
                <p className="type-page-title text-text">Page title · 24px</p>
                <p className="type-section-title text-text">Section title · 18px</p>
                <p className="type-body text-text">Body text · 14px calm default copy</p>
                <p className="type-body-small text-text-secondary">
                  Table and secondary copy · 13px minimum
                </p>
                <p className="type-caption">Caption and helper text · 12px floor</p>
              </div>
              <div className="space-y-1 border-t border-border pt-3">
                <p className="type-body-small text-text" lang="si">
                  {MIXED_SCRIPT_SAMPLES.agencySi}
                </p>
                <p className="type-body-small text-text" lang="ta">
                  {MIXED_SCRIPT_SAMPLES.agencyTa}
                </p>
              </div>
            </div>
          </div>
        </Section>

        <Section
          id="controls"
          title="Controls & overlay elevation"
          description="Flat 1px-bordered cards for content; soft shadow reserved for overlays."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-4 rounded-lg border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button">Primary</Button>
                <Button type="button" variant="outline">Outline</Button>
                <Button type="button" variant="secondary">Secondary</Button>
                <Button type="button" variant="ghost">Ghost</Button>
                <Button type="button" variant="destructive">Destructive</Button>
                <Button type="button" variant="link">Link</Button>
              </div>
              <div className="max-w-sm">
                <label htmlFor="preview-search" className="type-label mb-1.5 block text-text">
                  Filter by corridor name
                </label>
                <Input id="preview-search" placeholder="e.g. Galle Road, Kelani Bridge" />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-5 shadow-sm">
              <p className="type-card-title text-text">Overlay surface (shadow-sm)</p>
              <p className="type-body-small mt-1 text-text-secondary">
                Popovers, dropdown menus, and modal dialogs use the single soft overlay shadow token.
              </p>
            </div>
          </div>
        </Section>

        <Section
          id="feedback-states"
          title="Empty, unavailable & error states"
          description="Reused directly from components/feedback/* without duplication."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <EmptyState
              variant="empty"
              title="No inspections scheduled"
              description="Submitted site inspection requests will appear here."
            />
            <EmptyState
              variant="unavailable"
              title="Corridor telemetry unavailable"
              description="Sensor summary could not be retrieved right now."
            />
            <ErrorState
              title="Could not load budget summary"
              description="The summary request timed out. Please try again."
              onRetry={() => undefined}
            />
          </div>
        </Section>
      </div>
    </main>
  );
}
