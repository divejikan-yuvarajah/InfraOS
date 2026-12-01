import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { contrastRatio } from "@/lib/design/contrast";

import {
  CHART_DARK_HEX,
  CHART_HEX,
  CHART_SERIES,
  hasPlottableData,
  lineType,
  percentShare,
  showDots,
  truncateLabel,
} from "./chart-theme";

function labOf(hex: string): [number, number, number] {
  const c = hex.replace("#", "");
  const lin = [0, 2, 4].map((i) => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const [r, g, b] = lin;
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIE76 colour difference. */
function deltaE(a: string, b: string): number {
  const p = labOf(a);
  const q = labOf(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

describe("chart palette contrast (Phase 4d)", () => {
  it("axis text on white is at least 4.5:1", () => {
    expect(contrastRatio(CHART_HEX.axisText, CHART_HEX.canvas)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(CHART_HEX.series.map((c, i) => [i + 1, c] as const))("series colour chart-%i (%s) is at least 3:1 on white", (_i, hex) => {
    expect(contrastRatio(hex, CHART_HEX.canvas)).toBeGreaterThanOrEqual(3);
  });

  it("gridlines stay light and axis line stays visible", () => {
    expect(contrastRatio(CHART_HEX.grid, CHART_HEX.canvas)).toBeLessThan(1.5);
    // The axis line is decorative, so it only needs to read slightly darker than the grid.
    expect(contrastRatio(CHART_HEX.axisLine, CHART_HEX.canvas)).toBeGreaterThan(contrastRatio(CHART_HEX.grid, CHART_HEX.canvas));
  });

  it("series colours are distinguishable: every pair differs by CIE76 deltaE >= 30", () => {
    // Documented check. Colour is never the only cue, because labels and legend text always accompany it.
    const s = CHART_HEX.series;
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j < s.length; j++) {
        expect(deltaE(s[i]!, s[j]!), `chart-${i + 1} vs chart-${j + 1}`).toBeGreaterThanOrEqual(30);
      }
    }
  });

  it("has six categorical colours", () => {
    expect(CHART_SERIES).toHaveLength(6);
    expect(CHART_HEX.series).toHaveLength(6);
  });
});

describe("chart tokens in tokens.css", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "src/styles/tokens.css"), "utf8");
  const shellBlock = css.slice(css.indexOf("[data-app-shell] {"));

  it("defines chart-1..6 scoped to [data-app-shell] and matching the theme hex values", () => {
    CHART_HEX.series.forEach((hex, i) => {
      expect(shellBlock).toContain(`--chart-${i + 1}: ${hex};`);
    });
    expect(shellBlock).toContain(`--chart-axis-text: ${CHART_HEX.axisText};`);
    expect(shellBlock).toContain(`--chart-grid: ${CHART_HEX.grid};`);
    expect(shellBlock).toContain("--chart-tooltip-bg:");
  });

  it("does not redefine chart colours at :root, so public pages are unchanged", () => {
    const beforeShell = css.slice(0, css.indexOf("[data-app-shell] {"));
    expect(beforeShell).not.toContain("--chart-6");
    expect(beforeShell).not.toContain("--chart-axis-text");
  });

  it("defines dark chart tokens with >= 3:1 series contrast and >= 4.5:1 axis text on dark surface", () => {
    const darkBlock = css.slice(css.indexOf('[data-app-theme="dark"]'));
    expect(contrastRatio(CHART_DARK_HEX.axisText, CHART_DARK_HEX.canvas)).toBeGreaterThanOrEqual(4.5);
    CHART_DARK_HEX.series.forEach((hex, i) => {
      expect(contrastRatio(hex, CHART_DARK_HEX.canvas), `dark chart-${i + 1} (${hex})`).toBeGreaterThanOrEqual(3);
      expect(darkBlock).toContain(`--chart-${i + 1}: ${hex};`);
    });
    expect(darkBlock).toContain(`--chart-axis-text: ${CHART_DARK_HEX.axisText};`);
    expect(darkBlock).toContain(`--chart-grid: ${CHART_DARK_HEX.grid};`);
  });
});

describe("chart helpers", () => {
  it("hasPlottableData is false for empty or all-null data, never treating null as zero", () => {
    const series = [{ key: "a", label: "A" }];
    expect(hasPlottableData([], series)).toBe(false);
    expect(hasPlottableData([{ x: "1", a: null }, { x: "2" }], series)).toBe(false);
    expect(hasPlottableData([{ x: "1", a: Number.NaN }], series)).toBe(false);
    expect(hasPlottableData([{ x: "1", a: 0 }], series)).toBe(true);
  });

  it("uses monotone curves from 4 points and straight lines below", () => {
    expect(lineType(3)).toBe("linear");
    expect(lineType(4)).toBe("monotone");
  });

  it("shows dots for 12 or fewer points", () => {
    expect(showDots(12)).toBe(true);
    expect(showDots(13)).toBe(false);
  });

  it("truncates long labels, including Sinhala and Tamil, without splitting characters", () => {
    expect(truncateLabel("short", 10)).toBe("short");
    const out = truncateLabel("இலங்கை வீதி அபிவிருத்தி அதிகாரசபை", 10);
    expect(Array.from(out)).toHaveLength(10);
    expect(out.endsWith("…")).toBe(true);
    expect(truncateLabel("මාර්ග සංවර්ධන අධිකාරිය", 30)).toBe("මාර්ග සංවර්ධන අධිකාරිය");
  });

  it("computes shares with one decimal and returns null for a zero total", () => {
    expect(percentShare(1, 3)).toBe(33.3);
    expect(percentShare(5, 0)).toBeNull();
  });
});
