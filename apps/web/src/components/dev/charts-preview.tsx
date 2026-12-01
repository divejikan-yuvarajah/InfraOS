"use client";

import { useState } from "react";

import { ChartCard } from "@/components/charts/chart-card";
import { BarChart, DonutChart, LineAreaChart, Sparkline } from "@/components/charts/lazy";
import { AppShell } from "@/components/shell/app-shell";
import type { AuthLocale } from "@/lib/auth/types";

/** Dev-only. Synthetic data only; never calls the API. Shows every chart kit state and layout. */

const DAYS = ["01-01", "01-02", "01-03", "01-04", "01-05", "01-06", "01-07", "01-08"];
const TREND = DAYS.map((d, i) => ({ day: d, created: 4 + ((i * 3) % 7), resolved: 2 + ((i * 5) % 6) }));
const WITH_GAP = DAYS.map((d, i) => ({ day: d, value: i === 3 || i === 4 ? null : 10 + i * 2 }));
const MANY = Array.from({ length: 40 }, (_, i) => ({ day: `D${i + 1}`, value: 20 + Math.round(10 * Math.sin(i / 3)) + (i % 5) }));
const SERIES_2 = [
  { key: "created", label: "Created" },
  { key: "resolved", label: "Resolved" },
];
const LONG_LABELS = [
  { name: "මාර්ග සංවර්ධන අධිකාරිය — බස්නාහිර පළාත් මාර්ග අංශය", value: 14 },
  { name: "இலங்கை வீதி அபிவிருத்தி அதிகாரசபை — மேல் மாகாண பிரிவு", value: 9 },
  { name: "National Water Supply and Drainage Board, Greater Colombo North Region", value: 6 },
  { name: "Short name", value: 3 },
];
const DONUT = [
  { key: "a", label: "Approved", value: 18 },
  { key: "b", label: "Under review", value: 7 },
  { key: "c", label: "Rejected", value: 3 },
  { key: "d", label: "Not recorded", value: null },
];

export function ChartsPreview() {
  const [locale, setLocale] = useState<AuthLocale>("en");
  return (
    <AppShell
      title="Chart kit preview"
      section="Dev"
      hidePageHeader
      previewOverride={{
        role: "PROJECT_MANAGER",
        displayName: "Demo PM",
        agencyDisplay: "Demo agency",
        pathname: "/dashboard",
        locale,
        onLocaleChange: setLocale,
        unreadCount: 0,
        conflictCount: 0,
        coordinationCount: 0,
        notifications: [],
      }}
    >
      <p className="mb-4 text-sm text-text-muted">Synthetic data. No API calls. Resize to 390px to check narrow layouts.</p>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Line, two series" description="Straight lines under 4 points, monotone from 4" updatedAt="10:42">
          <LineAreaChart data={TREND} xKey="day" xLabel="Day" series={SERIES_2} ariaLabel="Created and resolved per day" />
        </ChartCard>
        <ChartCard title="Area with a gap" description="Missing values leave a gap, never a zero" badge={{ label: "Demo data", variant: "info" }}>
          <LineAreaChart data={WITH_GAP} xKey="day" xLabel="Day" series={[{ key: "value", label: "Value" }]} variant="area" ariaLabel="Value per day with two missing days" />
        </ChartCard>
        <ChartCard title="One point" description="A single real value">
          <LineAreaChart data={[{ day: "01-01", value: 12 }]} xKey="day" xLabel="Day" series={[{ key: "value", label: "Value" }]} ariaLabel="One data point" />
        </ChartCard>
        <ChartCard title="Many points (40)" description="No dots above 12 points; fewer ticks on narrow screens">
          <LineAreaChart data={MANY} xKey="day" xLabel="Day" series={[{ key: "value", label: "Value" }]} variant="area" ariaLabel="Forty daily values" />
        </ChartCard>
        <ChartCard title="Grouped bars" description="Direct value labels only when a chart has few bars">
          <BarChart data={TREND} xKey="day" xLabel="Day" series={SERIES_2} ariaLabel="Created and resolved, grouped" />
        </ChartCard>
        <ChartCard title="Stacked bars" description="Legend items toggle a series">
          <BarChart data={TREND} xKey="day" xLabel="Day" series={SERIES_2} stacked ariaLabel="Created and resolved, stacked" />
        </ChartCard>
        <ChartCard title="Horizontal bars, long Sinhala and Tamil labels" description="Long labels truncate with a title and stay in the table">
          <BarChart
            data={LONG_LABELS}
            xKey="name"
            xLabel="Agency"
            series={[{ key: "value", label: "Open items" }]}
            orientation="rows"
            ariaLabel="Open items by agency"
            height={260}
            showLegend={false}
          />
        </ChartCard>
        <ChartCard title="Donut" description="Total in the centre. A missing value is listed as Not available">
          <DonutChart data={DONUT} ariaLabel="Decisions by outcome" centerLabel="decisions" />
        </ChartCard>
        <ChartCard title="Sparkline" description="Line through real points only">
          <div className="flex items-center gap-3 text-sm text-text-secondary">
            <Sparkline values={[3, 5, null, 8, 6, 9]} label="Trend: 3 → 9" />
            <span>Trend: 3 → 9</span>
          </div>
        </ChartCard>
        <ChartCard title="Loading" status="loading" />
        <ChartCard title="Empty" status="empty" emptyText="No records in this period." />
        <ChartCard title="Unavailable" status="unavailable" unavailableText="This metric is not recorded for your agency." />
        <ChartCard title="Error" status="error" errorText="This chart could not be loaded." onRetry={() => undefined} />
        <ChartCard title="All values missing (data present, nothing plottable)" description="Renders no line and no bars" status="ready">
          <LineAreaChart data={DAYS.map((d) => ({ day: d, value: null }))} xKey="day" xLabel="Day" series={[{ key: "value", label: "Value" }]} ariaLabel="No plottable values" />
          <p className="text-sm text-text-muted">The chart area is empty because no value exists. It is never drawn as zero.</p>
        </ChartCard>
      </div>
    </AppShell>
  );
}
