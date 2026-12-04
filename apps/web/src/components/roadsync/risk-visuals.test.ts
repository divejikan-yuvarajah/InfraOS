import { describe, expect, it } from "vitest";

import { BAND_ICON, bandOfScore, normalizeBand } from "./risk-visuals";

describe("RoadSync severity band normalization regression (Priority 01)", () => {
  it("normalizes uppercase and legacy severity bands to canonical lowercase keys", () => {
    expect(normalizeBand("HIGH")).toBe("high");
    expect(normalizeBand("CRITICAL")).toBe("critical");
    expect(normalizeBand("MEDIUM")).toBe("medium");
    expect(normalizeBand("MODERATE")).toBe("medium");
    expect(normalizeBand("LOW")).toBe("low");
    expect(normalizeBand("INFO")).toBe("info");
    expect(normalizeBand("  High  ")).toBe("high");
  });

  it("falls back safely to info for null, undefined, or unrecognized values", () => {
    expect(normalizeBand(null)).toBe("info");
    expect(normalizeBand(undefined)).toBe("info");
    expect(normalizeBand("")).toBe("info");
    expect(normalizeBand("UNKNOWN_BAND")).toBe("info");
    expect(normalizeBand(42)).toBe("info");
  });

  it("guarantees every normalized band resolves to a defined icon component", () => {
    const inputs: unknown[] = ["HIGH", "CRITICAL", "MEDIUM", "LOW", "INFO", "MODERATE", "", null, undefined, "LEGACY"];
    for (const raw of inputs) {
      const normalized = normalizeBand(raw);
      expect(BAND_ICON[normalized]).toBeDefined();
    }
  });

  it("maps numeric scores across all bands cleanly", () => {
    expect(bandOfScore(5)).toBe("info");
    expect(bandOfScore(25)).toBe("low");
    expect(bandOfScore(50)).toBe("medium");
    expect(bandOfScore(75)).toBe("high");
    expect(bandOfScore(95)).toBe("critical");
  });
});
