import { describe, expect, it } from "vitest";

import type { AuthLocale } from "@/lib/auth/types";

import { formatLkrMinor } from "./format-lkr";

/** Verbatim copy of the implementation that lived in project-dashboard.tsx and role-command-views.tsx. */
function previous(amountMinor: number, locale: AuthLocale): string {
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat(
      locale === "si" ? "si-LK" : locale === "ta" ? "ta-LK" : "en-LK",
      { style: "currency", currency: "LKR", maximumFractionDigits: 0 },
    ).format(major);
  } catch {
    return `LKR ${major.toLocaleString()}`;
  }
}

describe("formatLkrMinor (shared)", () => {
  it.each([0, 99, 100, 123456, 1245000000, -50000])("matches previous output for %i in every locale", (amount) => {
    for (const locale of ["en", "si", "ta"] as const) {
      expect(formatLkrMinor(amount, locale)).toBe(previous(amount, locale));
    }
  });

  it("converts minor units to whole rupees", () => {
    expect(formatLkrMinor(1245000000, "en")).toContain("12,450,000");
  });
});
