import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PARTIAL_SCAN_COPY, PartialScanBanner } from "./partial-scan-banner";

describe("RoadSync PartialScanBanner (Phase 6 Part B4)", () => {
  it("renders nothing when scanCoverage is missing or partial is false", () => {
    expect(renderToStaticMarkup(React.createElement(PartialScanBanner, {}))).toBe("");
    expect(
      renderToStaticMarkup(
        React.createElement(PartialScanBanner, {
          scanCoverage: { partial: false, scanned: 10, available: 10 },
        }),
      ),
    ).toBe("");
  });

  it("renders accessible warning banner when partial is true in en, si, ta", () => {
    for (const locale of ["en", "si", "ta"] as const) {
      const html = renderToStaticMarkup(
        React.createElement(PartialScanBanner, {
          locale,
          scanCoverage: {
            partial: true,
            scanned: 50,
            available: 120,
            capReason: "candidate_cap",
          },
        }),
      );
      expect(html).toContain('role="alert"');
      expect(html).toContain('data-partial-scan="true"');
      expect(html).toContain(PARTIAL_SCAN_COPY[locale].title);
    }
  });
});
