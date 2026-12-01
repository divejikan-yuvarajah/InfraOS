import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BarChart } from "./bar-chart";
import { ChartCard } from "./chart-card";
import { ChartDataTable } from "./chart-data-table";
import { DonutChart } from "./donut-chart";
import { LineAreaChart } from "./line-area-chart";

const SIZE = { width: 480, height: 240 };
const SERIES = [{ key: "a", label: "Series A" }];

describe("ChartCard states", () => {
  const child = createElement("p", null, "CHART-BODY");

  it("shows the chart, a title and an Updated time when ready", () => {
    const html = renderToStaticMarkup(createElement(ChartCard, { title: "Trend", updatedAt: "10:42" }, child));
    expect(html).toContain("CHART-BODY");
    expect(html).toContain("Trend");
    expect(html).toContain("Updated 10:42");
  });

  it("does not show Updated when no real timestamp is given", () => {
    const html = renderToStaticMarkup(createElement(ChartCard, { title: "Trend" }, child));
    expect(html).not.toContain("Updated");
  });

  it.each([
    ["loading", "Loading chart"],
    ["empty", "EMPTY-TEXT"],
    ["unavailable", "UNAVAILABLE-TEXT"],
    ["error", "ERROR-TEXT"],
  ] as const)("shows the %s state and never the chart body", (status, text) => {
    const html = renderToStaticMarkup(
      createElement(
        ChartCard,
        { title: "Trend", status, emptyText: "EMPTY-TEXT", unavailableText: "UNAVAILABLE-TEXT", errorText: "ERROR-TEXT" },
        child,
      ),
    );
    expect(html).toContain(text);
    expect(html).not.toContain("CHART-BODY");
  });
});

describe("unavailable data never renders a zero line or bar", () => {
  const NULL_DATA = [
    { x: "1", a: null },
    { x: "2", a: undefined },
    { x: "3" },
  ];

  it("LineAreaChart draws no series for all-null data", () => {
    const html = renderToStaticMarkup(
      createElement(LineAreaChart, { data: NULL_DATA, xKey: "x", xLabel: "X", series: SERIES, ariaLabel: "t", fixedSize: SIZE, showLegend: false }),
    );
    // recharts only draws series client-side, so the guard is tested at the wrapper: no chart is mounted at all.
    expect(html).not.toContain("recharts-wrapper");
    expect(html).not.toContain("<path");
  });

  it("BarChart draws no bars for all-null data", () => {
    const html = renderToStaticMarkup(
      createElement(BarChart, { data: NULL_DATA, xKey: "x", xLabel: "X", series: SERIES, ariaLabel: "t", fixedSize: SIZE, showLegend: false }),
    );
    expect(html).not.toContain("recharts-wrapper");
    expect(html).not.toContain("<rect");
  });

  it("DonutChart draws no slices when every value is missing", () => {
    const html = renderToStaticMarkup(
      createElement(DonutChart, { data: [{ key: "a", label: "A", value: null }], ariaLabel: "t", fixedSize: SIZE }),
    );
    expect(html).not.toContain("recharts-pie");
    expect(html).toContain("Not available");
  });

  it("the hidden data table says Not available for a missing value, not 0", () => {
    const html = renderToStaticMarkup(
      createElement(ChartDataTable, { caption: "c", xKey: "x", xLabel: "X", data: [{ x: "1", a: null }, { x: "2", a: 0 }], series: SERIES }),
    );
    expect(html).toContain("Not available");
    expect(html).toContain("<td>0</td>");
  });
});

describe("charts mount for real data", () => {
  it("LineAreaChart draws a line and has a summary label and a hidden table", () => {
    const html = renderToStaticMarkup(
      createElement(LineAreaChart, {
        data: [{ x: "Mon", a: 1 }, { x: "Tue", a: 3 }],
        xKey: "x",
        xLabel: "Day",
        series: SERIES,
        ariaLabel: "Daily summary",
        fixedSize: SIZE,
      }),
    );
    expect(html).toContain("recharts-wrapper");
    expect(html).toContain('aria-label="Daily summary"');
    expect(html).toContain("sr-only");
  });

  it("BarChart draws bars for real data including a real zero", () => {
    const html = renderToStaticMarkup(
      createElement(BarChart, {
        data: [{ x: "A", a: 0 }, { x: "B", a: 4 }],
        xKey: "x",
        xLabel: "Item",
        series: SERIES,
        ariaLabel: "Items",
        fixedSize: SIZE,
      }),
    );
    expect(html).toContain("recharts-wrapper");
    expect(html).toContain("<td>0</td>");
  });

  it("DonutChart shows the total and each category's value and share", () => {
    const html = renderToStaticMarkup(
      createElement(DonutChart, {
        data: [{ key: "a", label: "Alpha", value: 3 }, { key: "b", label: "Beta", value: 1 }],
        ariaLabel: "Split",
        fixedSize: SIZE,
      }),
    );
    expect(html).toContain(">4<");
    expect(html).toContain("3 (75%)");
    expect(html).toContain("1 (25%)");
  });
});
