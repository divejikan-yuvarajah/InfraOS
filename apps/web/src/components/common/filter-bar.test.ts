import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FilterBar } from "./filter-bar";

describe("FilterBar (Phase 02 Task 07)", () => {
  it("renders semantic search landmark, active filter chips, and reset button", () => {
    const html = renderToStaticMarkup(
      React.createElement(FilterBar, {
        q: "kelani",
        onQChange: () => {},
        searchPlaceholder: "Search projects",
        activeChips: [{ key: "status", label: "Status: Active", onRemove: () => {} }],
        onReset: () => {},
        hasActiveFilters: true,
      }),
    );
    expect(html).toContain('role="search"');
    expect(html).toContain("Search projects");
    expect(html).toContain("Status: Active");
    expect(html).toContain("Remove filter Status: Active");
    expect(html).toContain("Reset");
    expect(html).not.toContain("cac-inset");
  });
});
