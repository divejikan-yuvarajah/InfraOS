"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, BookOpenIcon, ShieldAlertIcon, DatabaseIcon } from "lucide-react";
import { fetchRiskMethodology } from "@/lib/risk/api";
import { CATEGORY_LABELS } from "@/lib/risk/view";

export function RiskMethodologyClient() {
  const { data: methodology } = useQuery({
    queryKey: ["risk", "methodology"],
    queryFn: fetchRiskMethodology,
    staleTime: 300_000,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Breadcrumb / Back link */}
      <div>
        <Link
          href="/risk"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-link"
        >
          <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
          <span>Back to Risk Intelligence Dashboard</span>
        </Link>
      </div>

      {/* Header & Prominent Honesty Statement */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded bg-status-warning-bg px-2 py-0.5 text-xs font-bold text-status-warning-fg  ">
            <BookOpenIcon className="size-3.5" aria-hidden="true" />
            Transparent System Architecture
          </span>
          <span className="text-xs text-text-muted">·</span>
          <span className="text-xs text-text-muted">
            Engine Version: {methodology?.engineVersion ?? "r1"}
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          Risk Intelligence Methodology &amp; Rules Catalog
        </h1>

        <div className="rounded-xl border border-status-warning-border bg-status-warning-bg p-5  ">
          <div className="flex items-start gap-3">
            <ShieldAlertIcon className="size-5 shrink-0 text-status-warning-fg mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-xs text-status-warning-fg ">
              <h2 className="font-bold text-sm">Auditable Rule-Based Baseline Notice</h2>
              <p className="leading-relaxed">
                {methodology?.honestyStatement ??
                  "This platform implements a deterministic rule-based evaluation baseline grounded in statutory engineering thresholds. It is not an unverified predictive machine learning model. No probability or accuracy claims are made. Every flagged indicator provides verifiable, linked evidence references and transparent formula steps for statutory oversight and audit compliance."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Scoring & Index Definitions */}
      <section aria-labelledby="scoring-heading" className="rounded-xl border border-border bg-surface p-6 space-y-4">
        <h2 id="scoring-heading" className="text-base font-bold text-text-primary">
          Scoring Formulation &amp; Aggregation Logic
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-surface-muted border border-border/50 space-y-2">
            <h3 className="font-semibold text-text-primary">Rule-points Severity Weights</h3>
            <p className="text-text-muted">
              Triggered indicators contribute rule points according to static severity tiers:
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <span className="rounded bg-status-info-bg px-2 py-0.5 text-link border border-status-info-border">
                INFO: 0 pts
              </span>
              <span className="rounded bg-status-success-bg px-2 py-0.5 text-status-success-fg border border-status-success-border">
                LOW: 5 pts
              </span>
              <span className="rounded bg-status-warning-bg px-2 py-0.5 text-status-warning-fg border border-status-warning-border">
                MODERATE: 12 pts
              </span>
              <span className="rounded bg-status-warning-bg px-2 py-0.5 text-status-warning-fg border border-status-warning-border">
                HIGH: 25 pts
              </span>
              <span className="rounded bg-status-danger-bg px-2 py-0.5 text-status-danger-fg border border-status-danger-border">
                CRITICAL: 40 pts
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-surface-muted border border-border/50 space-y-2">
            <h3 className="font-semibold text-text-primary">Level Derivation Rules</h3>
            <ul className="list-disc list-inside space-y-1 text-text-secondary text-xs">
              <li><strong>CRITICAL</strong>: Any CRITICAL indicator or Category Index ≥ 70 pts</li>
              <li><strong>HIGH</strong>: Any HIGH indicator or Category Index ≥ 45 pts</li>
              <li><strong>MODERATE</strong>: Any MODERATE indicator or Category Index ≥ 20 pts</li>
              <li><strong>LOW</strong>: Sufficient / Limited data and points &lt; 20 pts</li>
              <li><strong>NOT_ASSESSABLE</strong>: Headline category inputs absent</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Rules Catalog Table */}
      <section aria-labelledby="catalog-heading" className="rounded-xl border border-border bg-surface p-6 space-y-4">
        <div>
          <h2 id="catalog-heading" className="text-base font-bold text-text-primary">
            Catalog of Risk Indicator Rules
          </h2>
          <p className="text-xs text-text-muted">
            The complete inventory of deterministic indicator rules active in Engine {methodology?.engineVersion ?? "r1"}.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">Catalog of risk indicators</caption>
            <thead>
              <tr className="border-b border-border bg-surface-muted font-semibold text-text-secondary">
                <th scope="col" className="p-3">Code</th>
                <th scope="col" className="p-3">Category</th>
                <th scope="col" className="p-3">Rule Title</th>
                <th scope="col" className="p-3">Data Source</th>
                <th scope="col" className="p-3">Possible Severities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {(methodology?.rulesCatalog ?? []).map((rule) => (
                <tr key={rule.code} className="hover:bg-surface-muted">
                  <td className="p-3 font-bold text-link">{rule.code}</td>
                  <td className="p-3 text-text-secondary">{CATEGORY_LABELS[rule.category] ?? rule.category}</td>
                  <td className="p-3 font-medium text-text-primary">{rule.titleKey}</td>
                  <td className="p-3 text-text-muted">{rule.dataSourceKey}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1 text-xs">
                      {rule.severities.map((sev) => (
                        <span key={sev} className="rounded bg-surface-muted px-1.5 py-0.5 border border-border/50">
                          {sev}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Future Statistical Modeling Readiness Panel */}
      {methodology?.historyStats ? (
        <section aria-labelledby="readiness-heading" className="rounded-xl border border-border bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2">
            <DatabaseIcon className="size-5 text-link" aria-hidden="true" />
            <h2 id="readiness-heading" className="text-base font-bold text-text-primary">
              Data Readiness for Statistical Models
            </h2>
          </div>

          <p className="text-xs text-text-muted leading-relaxed">
            {methodology.historyStats.readinessStatement}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
            <div className="p-4 rounded-lg bg-surface-muted border border-border/50">
              <span className="text-text-muted block">Completed Projects Recorded</span>
              <span className="text-xl font-bold text-text-primary">
                {methodology.historyStats.completedProjectsCount}
              </span>
            </div>
            <div className="p-4 rounded-lg bg-surface-muted border border-border/50">
              <span className="text-text-muted block">With Verified Actual End Date</span>
              <span className="text-xl font-bold text-text-primary">
                {methodology.historyStats.completedWithActualEndDateCount}
              </span>
            </div>
            <div className="p-4 rounded-lg bg-surface-muted border border-border/50">
              <span className="text-text-muted block">Comparable History Sets</span>
              <span className="text-xl font-bold text-text-primary">
                {methodology.historyStats.comparableSetsAvailable}
              </span>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
