import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  ConflictSeverityBadge,
  ConflictStatusBadge,
  ProjectStatusBadge,
  StatusBadge,
  WorkStatusBadge,
} from "@/components/common/status-badge";
import {
  normalizeStatusVariant,
  type CanonicalStatusVariant,
} from "@/lib/design/semantic-colors";

const CANONICAL_VARIANTS: readonly CanonicalStatusVariant[] = [
  "success",
  "warning",
  "danger",
  "info",
  "neutral",
];

describe("StatusBadge", () => {
  it.each(CANONICAL_VARIANTS)(
    "renders canonical %s variant with label and Lucide icon",
    (variant) => {
      const label = `Status ${variant}`;
      const html = renderToStaticMarkup(
        React.createElement(StatusBadge, { variant, label }),
      );

      expect(html).toContain(`data-status-variant="${variant}"`);
      expect(html).toContain(`data-variant="${variant}"`);
      expect(html).toContain(label);
      expect(html).toContain("<svg");
      expect(html).toContain('aria-hidden="true"');
    },
  );

  it("normalizes legacy variants (critical -> danger, pending -> warning) for backward compatibility", () => {
    expect(normalizeStatusVariant("critical")).toBe("danger");
    expect(normalizeStatusVariant("pending")).toBe("warning");

    const criticalHtml = renderToStaticMarkup(
      React.createElement(StatusBadge, {
        variant: "critical",
        label: "Delayed",
      }),
    );
    expect(criticalHtml).toContain('data-status-variant="danger"');
    expect(criticalHtml).toContain("Delayed");

    const pendingHtml = renderToStaticMarkup(
      React.createElement(StatusBadge, {
        variant: "pending",
        label: "Submitted",
      }),
    );
    expect(pendingHtml).toContain('data-status-variant="warning"');
    expect(pendingHtml).toContain("Submitted");
  });

  it("supports children fallback and sm/md sizes", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        StatusBadge,
        { variant: "info", size: "sm" },
        "Planned",
      ),
    );
    expect(html).toContain("Planned");
    expect(html).toContain("h-5");
  });

  it("keeps domain wrapper badges working with normalized variants", () => {
    const projectHtml = renderToStaticMarkup(
      React.createElement(ProjectStatusBadge, { status: "DELAYED" }),
    );
    expect(projectHtml).toContain('data-status-variant="danger"');
    expect(projectHtml).toContain("Delayed");

    const workHtml = renderToStaticMarkup(
      React.createElement(WorkStatusBadge, { status: "PLANNED" }),
    );
    expect(workHtml).toContain('data-status-variant="info"');
    expect(workHtml).toContain("Planned");

    const conflictStatusHtml = renderToStaticMarkup(
      React.createElement(ConflictStatusBadge, { status: "OPEN" }),
    );
    expect(conflictStatusHtml).toContain('data-status-variant="warning"');
    expect(conflictStatusHtml).toContain("Open");

    const severityHtml = renderToStaticMarkup(
      React.createElement(ConflictSeverityBadge, { severity: "HIGH" }),
    );
    expect(severityHtml).toContain('data-status-variant="danger"');
    expect(severityHtml).toContain("High");
  });
});
