"use client";

import { BadgeCheckIcon, DownloadIcon, GlobeIcon, HeartPulseIcon, SaveIcon, ShieldIcon } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { TrustOperationsNav } from "@/components/admin/governance-studio-nav";
import { StatusBadge } from "@/components/common/status-badge";
import { TermTooltip } from "@/components/common/term-tooltip";
import { EmptyState } from "@/components/feedback/empty-state";
import { apiClient } from "@/lib/api/client";

export function AdminSystemPageClient() {
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState("15");
  const [hardwareAttestationEnabled, setHardwareAttestationEnabled] = useState(true);
  const [sodRoleCap, setSodRoleCap] = useState("7");
  const [dualCustodyRequired, setDualCustodyRequired] = useState(true);
  const [spatialDatum, setSpatialDatum] = useState(
    "SLD99 / Sri Lanka Grid 1999 (EPSG:5234)",
  );
  const [horizontalToleranceM, setHorizontalToleranceM] = useState("15.0");
  const [verticalDepthM, setVerticalDepthM] = useState("2.5");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [diagRunning, setDiagRunning] = useState(false);

  const healthQ = useQuery({
    queryKey: ["system", "health-probe"],
    queryFn: () =>
      apiClient<{ status?: string; data?: { status?: string } }>("/api/v1/health", {
        method: "GET",
      }),
    staleTime: 15_000,
    retry: false,
  });

  const handleTriggerHealthSweep = async () => {
    setDiagRunning(true);
    try {
      const result = await healthQ.refetch();
      setSaveMessage(
        result.isError
          ? `Health endpoint probe at ${new Date().toLocaleTimeString()}: /api/v1/health did not respond.`
          : `Health endpoint probe at ${new Date().toLocaleTimeString()}: /api/v1/health responded.`,
      );
    } finally {
      setDiagRunning(false);
    }
  };

  const handleCommitConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(
      `Settings kept in this browser session only (Timeout: ${sessionTimeoutMinutes}m, Datum: ${spatialDatum.slice(0, 14)}, Buffer: ${horizontalToleranceM}m / ${verticalDepthM}m). They are not saved to the server.`,
    );
  };

  const handleExportManifest = () => {
    const manifest = {
      exportedAt: new Date().toISOString(),
      module: "Platform configuration draft",
      parameters: {
        sessionTimeoutMinutes: Number(sessionTimeoutMinutes),
        hardwareAttestationEnabled,
        sodRoleCap: Number(sodRoleCap),
        dualCustodyRequired,
        spatialDatum,
        horizontalToleranceM: Number(horizontalToleranceM),
        verticalDepthM: Number(verticalDepthM),
      },
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `infraos-sovereign-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <StaffWorkspaceShell
      title="Platform configuration and system health"
      subtitle="Configuration draft and API health check. Settings on this page are not saved to the server."
      wide
      breadcrumbs={[{ label: "Administration", href: "/admin/governance" }, { label: "System" }]}
      actions={
        <>
          <button type="button" onClick={handleExportManifest} className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted disabled:opacity-50">
            <DownloadIcon className="size-4" aria-hidden="true" />
            <span>Export draft (JSON)</span>
          </button>
          <button type="button" onClick={() => void handleTriggerHealthSweep()} disabled={diagRunning} className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted disabled:opacity-50">
            <HeartPulseIcon className="size-4" aria-hidden="true" />
            <span>{diagRunning ? "Checking…" : "Check API health"}</span>
          </button>
          <button
            type="button"
            onClick={(e) => handleCommitConfig(e)}
            className="type-label inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90"
          >
            <SaveIcon className="size-4" aria-hidden="true" />
            <span>Keep settings for this session</span>
          </button>
        </>
      }
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 p-4 sm:p-6">
        <TrustOperationsNav active="system" />
        {saveMessage && (
          <div
            role="status"
            className="bg-status-success-bg text-status-success-fg border border-status-success-border rounded-lg px-4 py-3 flex items-center justify-between text-xs"
          >
            <div className="flex items-center gap-2">
              <BadgeCheckIcon className="size-4.5 text-status-success-fg" aria-hidden="true" />
              <span>{saveMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveMessage(null)}
              className="text-status-success-fg hover:underline font-mono text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Service Health Grid: genuine responsiveness vs uninstrumented dependencies */}
        <section
          aria-label="Service Health Grid"
          data-slot="service-health-grid"
          className="grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <div className="rounded-lg border border-border bg-surface p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                API Responsiveness
              </span>
              {healthQ.isPending ? (
                <StatusBadge variant="neutral" label="Checking…" />
              ) : (
                <StatusBadge
                  variant={healthQ.isError ? "danger" : "success"}
                  label={healthQ.isError ? "Not responding" : "Responding"}
                />
              )}
            </div>
            <p className="font-mono text-xs text-text-secondary">GET /api/v1/health</p>
            <p className="text-xs text-text-muted">
              {healthQ.dataUpdatedAt
                ? `Last checked ${new Date(healthQ.dataUpdatedAt).toLocaleTimeString()}`
                : "Awaiting probe result"}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-surface p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Database &amp; Queue Readiness
              </span>
              <StatusBadge variant="neutral" label="Not instrumented" />
            </div>
            <p className="text-xs text-text-secondary">
              No dedicated dependency readiness endpoint is exposed to the browser.
            </p>
            <p className="text-xs text-text-muted">
              Uptime percentages and latency histories are intentionally omitted.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-surface p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Local Draft Calibration
              </span>
              <StatusBadge variant="warning" label="Browser session only" />
            </div>
            <p className="font-mono text-sm font-semibold text-text">
              Buffer {horizontalToleranceM} m · Depth {verticalDepthM} m
            </p>
            <p className="text-xs text-text-muted">Draft reference values — not saved to server.</p>
          </div>
        </section>

        {/* section */}
        <form onSubmit={handleCommitConfig} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* section */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            {/* Panel 1: Local Reference Draft Parameters */}
            <div className="bg-surface rounded-lg border border-border shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 bg-surface-muted border-b border-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldIcon className="size-5 text-primary shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-semibold text-text leading-tight">
                      Platform Governance Reference Draft
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Browser-session planning parameters for export only — not enforced or persisted by the server
                    </p>
                  </div>
                </div>
                <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-status-warning-bg border border-status-warning-border text-status-warning-fg text-xs font-mono font-semibold">
                  Local Draft Only
                </span>
              </div>

              <div className="p-5 divide-y divide-outline-variant/30 flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
                  <div className="md:col-span-7">
                    <div className="font-label-lg text-label-lg text-on-surface">
                      Inactivity Session Timeout &amp; Token Rotation
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Maximum idle window before forced JWT re-authentication for privileged staff roles.
                    </p>
                  </div>
                  <div className="md:col-span-5 flex items-center justify-end gap-2">
                    <select
                      aria-label="Inactivity Session Timeout"
                      value={sessionTimeoutMinutes}
                      onChange={(e) => setSessionTimeoutMinutes(e.target.value)}
                      className="h-9 px-3 rounded border border-outline-variant/60 bg-surface-container-low text-xs font-mono text-on-surface font-semibold w-full md:w-auto"
                    >
                      <option value="15">15 Minutes (Strict Gov Standard)</option>
                      <option value="30">30 Minutes (Field Inspector Mode)</option>
                      <option value="60">60 Minutes (Command Center Wall)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-4">
                  <div className="md:col-span-8">
                    <div className="flex items-center gap-2">
                      <span className="font-label-lg text-label-lg text-on-surface">
                        Mandatory Hardware Security Key / MFA Attestation
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed text-xs font-bold">
                        Critical
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Require FIDO2/WebAuthn or GovPKI token for SUPER_ADMIN, GOV_ADMIN, and AGENCY_OFFICER mutations.
                    </p>
                  </div>
                  <div className="md:col-span-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setHardwareAttestationEnabled((v) => !v)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border font-mono text-xs font-bold ${
                        hardwareAttestationEnabled
                          ? "bg-status-success-bg border-status-success-border text-status-success-fg"
                          : "bg-surface-container border-outline-variant text-on-surface-variant"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          hardwareAttestationEnabled ? "bg-status-success-fg" : "bg-outline"
                        }`}
                      />
                      {hardwareAttestationEnabled ? "DRAFT: REQUIRE" : "DRAFT: OPTIONAL"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-4">
                  <div className="md:col-span-7">
                    <div className="font-label-lg text-label-lg text-on-surface">
                      Immutable Predefined Role Ceiling (SoD Guard)
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Prevents ad-hoc custom role creation outside the 7 statutory roles defined by the National Governance Charter.
                    </p>
                  </div>
                  <div className="md:col-span-5 flex items-center justify-end gap-2">
                    <input
                      aria-label="Immutable Predefined Role Ceiling"
                      type="text"
                      readOnly
                      value={`${sodRoleCap} Predefined Roles (LOCKED)`}
                      onChange={(e) => setSodRoleCap(e.target.value)}
                      className="h-9 px-3 rounded border border-outline-variant/60 bg-surface-container text-xs font-mono text-on-surface font-bold w-full md:w-56 text-right"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-4">
                  <div className="md:col-span-8">
                    <div className="font-label-lg text-label-lg text-on-surface">
                      Dual-Custody Agency Deactivation &amp; Reparenting
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Require secondary cryptographic verification and zero active project/permit blockers before agency tree mutations.
                    </p>
                  </div>
                  <div className="md:col-span-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setDualCustodyRequired((v) => !v)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border font-mono text-xs font-bold ${
                        dualCustodyRequired
                          ? "bg-status-success-bg border-status-success-border text-status-success-fg"
                          : "bg-surface-container border-outline-variant text-on-surface-variant"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          dualCustodyRequired ? "bg-status-success-fg" : "bg-outline"
                        }`}
                      />
                      {dualCustodyRequired ? "DRAFT: 2-KEY" : "DRAFT: 1-KEY"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 2: Spatial GIS Datum & RoadSync Clash Tolerance Calibration */}
            <div className="bg-surface-container-lowest rounded-lg border border-outline-variant/40 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 bg-surface-container border-b border-outline-variant/40 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GlobeIcon className="size-5 text-secondary" aria-hidden="true" />
                  <h3 className="font-title-md text-title-md text-on-surface">
                    Geospatial Datum &amp; RoadSync Clash Calibration
                  </h3>
                </div>
                <span className="font-mono text-xs text-on-surface-variant">
                  SURVEY DEPT. STANDARD
                </span>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/30">
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Default Cadastral Spatial Datum
                    <TermTooltip
                      term="SLD99 / Cadastral Spatial Datum"
                      explanation="Sri Lanka's official surveying coordinate grid (EPSG:5234) used to align road, water, and utility maps accurately."
                    />
                  </label>
                  <select
                    aria-label="Default Cadastral Spatial Datum"
                    value={spatialDatum}
                    onChange={(e) => setSpatialDatum(e.target.value)}
                    className="w-full h-9 px-2.5 rounded border border-outline-variant/60 bg-surface-container-lowest text-xs font-mono font-semibold text-on-surface"
                  >
                    <option>SLD99 / Sri Lanka Grid 1999 (EPSG:5234)</option>
                    <option>Kandawala / Sri Lanka Grid (EPSG:5235)</option>
                    <option>WGS 84 / Pseudo-Mercator (EPSG:3857)</option>
                  </select>
                  <p className="text-xs text-on-surface-variant mt-1.5">
                    Used for chainage stationing (km+m) and multi-utility corridor bounding boxes.
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/30">
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    RoadSync Spatial Buffer Tolerance
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label="Horizontal Buffer Tolerance (m)"
                      type="text"
                      value={horizontalToleranceM}
                      onChange={(e) => setHorizontalToleranceM(e.target.value)}
                      className="w-24 h-9 px-2.5 rounded border border-outline-variant/60 bg-surface-container-lowest text-xs font-mono font-bold text-on-surface"
                    />
                    <span className="text-xs font-mono text-on-surface-variant">
                      Meters Horizontal
                    </span>
                    <span className="text-outline">|</span>
                    <input
                      aria-label="Vertical Depth Tolerance (m)"
                      type="text"
                      value={verticalDepthM}
                      onChange={(e) => setVerticalDepthM(e.target.value)}
                      className="w-20 h-9 px-2.5 rounded border border-outline-variant/60 bg-surface-container-lowest text-xs font-mono font-bold text-on-surface"
                    />
                    <span className="text-xs font-mono text-on-surface-variant">m Depth</span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1.5">
                    Triggers automatic conflict detection between RDA, NWSDB, CEB, and SLT excavations.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 flex flex-col gap-6">
            <EmptyState
              title="Spatial ingestion status unavailable"
              description="This page does not read a data ingestion feed, so no ingestion events are shown."
            />
          </div>
        </form>
      </div>
    </StaffWorkspaceShell>
  );
}

