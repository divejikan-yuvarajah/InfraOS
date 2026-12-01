import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  INFRAOS_ACCESSIBLE_TEXT,
  INFRAOS_BRAND,
  INFRAOS_NEUTRALS,
} from "./brand-tokens";
import {
  contrastRatio,
  meetsWcagAaLargeText,
  meetsWcagAaNormalText,
} from "./contrast";
import { DARK_FOUNDATION_COLORS, FOUNDATION_COLORS } from "./design-tokens";

describe("INFRAOS color contrast (Step 17)", () => {
  it("primary button uses dark text on brand orange", () => {
    expect(
      meetsWcagAaNormalText(
        INFRAOS_ACCESSIBLE_TEXT.onBrand.primaryButton,
        INFRAOS_BRAND.orange,
      ),
    ).toBe(true);
    expect(
      contrastRatio(
        INFRAOS_ACCESSIBLE_TEXT.onBrand.primaryButton,
        INFRAOS_BRAND.orange,
      ),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("accessible orange text on white canvas", () => {
    expect(
      meetsWcagAaNormalText(
        INFRAOS_ACCESSIBLE_TEXT.onLight.orange,
        INFRAOS_NEUTRALS.surface,
      ),
    ).toBe(true);
  });

  it("status pending text on pending surface", () => {
    expect(
      meetsWcagAaNormalText(
        INFRAOS_ACCESSIBLE_TEXT.onLight.yellow,
        "#FFF8E6",
      ),
    ).toBe(true);
  });

  it("status success text on success surface", () => {
    expect(
      meetsWcagAaNormalText(
        INFRAOS_ACCESSIBLE_TEXT.onLight.green,
        "#ECFDF3",
      ),
    ).toBe(true);
  });

  it("critical text on critical surface", () => {
    expect(
      meetsWcagAaNormalText(
        INFRAOS_ACCESSIBLE_TEXT.onLight.critical,
        "#FDECEE",
      ),
    ).toBe(true);
  });

  it("white text on maroon destructive (large UI acceptable)", () => {
    expect(
      meetsWcagAaLargeText(
        INFRAOS_ACCESSIBLE_TEXT.onBrand.onMaroon,
        INFRAOS_BRAND.maroon,
      ),
    ).toBe(true);
    expect(
      meetsWcagAaNormalText(
        INFRAOS_ACCESSIBLE_TEXT.onBrand.onMaroon,
        INFRAOS_BRAND.maroon,
      ),
    ).toBe(true);
  });

  it("documents insufficient pairs (brand swatch as body text on white)", () => {
    expect(
      meetsWcagAaNormalText(INFRAOS_BRAND.orange, INFRAOS_NEUTRALS.surface),
    ).toBe(false);
    expect(
      meetsWcagAaNormalText(INFRAOS_BRAND.yellow, INFRAOS_NEUTRALS.surface),
    ).toBe(false);
  });
});

describe("Design foundation token contrast (Phase 1 WCAG AA)", () => {
  const lightSurfaces = [
    ["background", FOUNDATION_COLORS.background],
    ["surface", FOUNDATION_COLORS.surface],
    ["surfaceMuted", FOUNDATION_COLORS.surfaceMuted],
  ] as const;

  const textTokens = [
    ["text", FOUNDATION_COLORS.text],
    ["textSecondary", FOUNDATION_COLORS.textSecondary],
    ["textMuted", FOUNDATION_COLORS.textMuted],
  ] as const;

  for (const [textName, fg] of textTokens) {
    for (const [surfaceName, bg] of lightSurfaces) {
      it(`${textName} (${fg}) on ${surfaceName} (${bg}) meets WCAG AA normal text (>= 4.5:1)`, () => {
        const ratio = contrastRatio(fg, bg);
        expect(meetsWcagAaNormalText(fg, bg)).toBe(true);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("primaryForeground on primary meets WCAG AA normal text (>= 4.5:1)", () => {
    expect(
      meetsWcagAaNormalText(
        FOUNDATION_COLORS.primaryForeground,
        FOUNDATION_COLORS.primary,
      ),
    ).toBe(true);
  });

  it("destructiveForeground on destructive meets WCAG AA normal text (>= 4.5:1)", () => {
    expect(
      meetsWcagAaNormalText(
        FOUNDATION_COLORS.destructiveForeground,
        FOUNDATION_COLORS.destructive,
      ),
    ).toBe(true);
  });

  it("linkForeground on background and surface meets WCAG AA normal text (>= 4.5:1)", () => {
    expect(
      meetsWcagAaNormalText(
        FOUNDATION_COLORS.linkForeground,
        FOUNDATION_COLORS.background,
      ),
    ).toBe(true);
    expect(
      meetsWcagAaNormalText(
        FOUNDATION_COLORS.linkForeground,
        FOUNDATION_COLORS.surface,
      ),
    ).toBe(true);
  });

  const statusEntries = Object.entries(FOUNDATION_COLORS.status) as Array<
    [
      keyof typeof FOUNDATION_COLORS.status,
      { bg: string; fg: string; border: string },
    ]
  >;

  for (const [variant, pair] of statusEntries) {
    it(`status.${variant} foreground (${pair.fg}) on background (${pair.bg}) meets WCAG AA (>= 4.5:1)`, () => {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(meetsWcagAaNormalText(pair.fg, pair.bg)).toBe(true);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("stays in sync with apps/web/src/styles/tokens.css", () => {
    const tokensCssPath = path.resolve(
      process.cwd(),
      "src/styles/tokens.css",
    );
    const css = fs.readFileSync(tokensCssPath, "utf8");

    expect(css).toContain(`--background: ${FOUNDATION_COLORS.background};`);
    expect(css).toContain(`--surface: ${FOUNDATION_COLORS.surface};`);
    expect(css).toContain(`--surface-muted: ${FOUNDATION_COLORS.surfaceMuted};`);
    expect(css).toContain(`--text: ${FOUNDATION_COLORS.text};`);
    expect(css).toContain(`--text-muted: ${FOUNDATION_COLORS.textMuted};`);
    expect(css).toContain(
      `--status-success-fg: ${FOUNDATION_COLORS.status.success.fg};`,
    );
    expect(css).toContain(
      `--status-warning-fg: ${FOUNDATION_COLORS.status.warning.fg};`,
    );
    expect(css).toContain(
      `--status-danger-fg: ${FOUNDATION_COLORS.status.danger.fg};`,
    );
    expect(css).toContain(
      `--status-info-fg: ${FOUNDATION_COLORS.status.info.fg};`,
    );
    expect(css).toContain(
      `--status-neutral-fg: ${FOUNDATION_COLORS.status.neutral.fg};`,
    );
  });
});

describe("Authenticated shell tokens (Phase 2.1, scoped to [data-app-shell])", () => {
  const css = fs.readFileSync(
    path.resolve(__dirname, "../../styles/tokens.css"),
    "utf8",
  );
  const block = css.match(/\[data-app-shell\]\s*\{([^}]*)\}/)?.[1] ?? "";
  const token = (name: string): string => {
    const m = block.match(
      new RegExp(String.raw`--${name}:\s*(#[0-9a-fA-F]{6})\s*;`),
    );
    if (!m) throw new Error(`missing shell token --${name}`);
    return m[1];
  };

  const graphite = () => token("shell-sidebar-bg");
  const activeBg = () => token("shell-sidebar-bg-active");
  const hoverBg = () => token("shell-sidebar-bg-hover");
  const canvas = () => token("shell-canvas");

  it("defines the shell tokens only inside the scoped block, not :root", () => {
    expect(block).not.toBe("");
    const root = css.match(/:root\s*\{[^}]*\}/g)?.join("\n") ?? "";
    expect(root).not.toContain("--shell-");
  });

  it.each([
    ["sidebar text on graphite", "shell-sidebar-text", graphite, 4.5],
    ["muted sidebar text on graphite", "shell-sidebar-text-muted", graphite, 4.5],
    ["muted sidebar text on active item", "shell-sidebar-text-muted", activeBg, 4.5],
    ["muted sidebar text on hover item", "shell-sidebar-text-muted", hoverBg, 4.5],
    ["sidebar text on active item", "shell-sidebar-text", activeBg, 4.5],
    ["orange marker/text on graphite", "shell-sidebar-accent", graphite, 4.5],
    ["orange marker/icon on active item (UI 3:1)", "shell-sidebar-accent", activeBg, 3],
    ["danger text on graphite", "shell-sidebar-danger", graphite, 4.5],
    ["focus ring on graphite (UI 3:1)", "shell-sidebar-focus", graphite, 3],
    ["ink on warm canvas", "__ink", canvas, 4.5],
    ["muted text on warm canvas", "__muted", canvas, 4.5],
    ["focus ring on warm canvas (UI 3:1)", "shell-focus-on-canvas", canvas, 3],
  ])("%s meets WCAG AA", (_label, fgToken, bg, min) => {
    const fg =
      fgToken === "__ink"
        ? INFRAOS_NEUTRALS.text
        : fgToken === "__muted"
          ? FOUNDATION_COLORS.textMuted
          : token(fgToken);
    expect(contrastRatio(fg, bg())).toBeGreaterThanOrEqual(min);
  });
});

describe("Dark theme foundation contrast (Phase 5b WCAG AA)", () => {
  const darkSurfaces = [
    ["background", DARK_FOUNDATION_COLORS.background],
    ["surface", DARK_FOUNDATION_COLORS.surface],
    ["surfaceMuted", DARK_FOUNDATION_COLORS.surfaceMuted],
  ] as const;

  const darkText = [
    ["text", DARK_FOUNDATION_COLORS.text],
    ["textSecondary", DARK_FOUNDATION_COLORS.textSecondary],
    ["textMuted", DARK_FOUNDATION_COLORS.textMuted],
  ] as const;

  for (const [textName, fg] of darkText) {
    for (const [surfaceName, bg] of darkSurfaces) {
      it(`dark ${textName} (${fg}) on ${surfaceName} (${bg}) >= 4.5:1`, () => {
        expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("dark primaryForeground on primary >= 4.5:1", () => {
    expect(
      contrastRatio(
        DARK_FOUNDATION_COLORS.primaryForeground,
        DARK_FOUNDATION_COLORS.primary,
      ),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("dark primary, link, and focusRing >= 3:1 (link >= 4.5:1) on dark surface", () => {
    expect(
      contrastRatio(DARK_FOUNDATION_COLORS.primary, DARK_FOUNDATION_COLORS.surface),
    ).toBeGreaterThanOrEqual(3);
    expect(
      contrastRatio(DARK_FOUNDATION_COLORS.linkForeground, DARK_FOUNDATION_COLORS.surface),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(DARK_FOUNDATION_COLORS.focusRing, DARK_FOUNDATION_COLORS.surface),
    ).toBeGreaterThanOrEqual(3);
  });

  it.each([
    ["success", DARK_FOUNDATION_COLORS.status.success.fg, DARK_FOUNDATION_COLORS.status.success.bg],
    ["warning", DARK_FOUNDATION_COLORS.status.warning.fg, DARK_FOUNDATION_COLORS.status.warning.bg],
    ["danger", DARK_FOUNDATION_COLORS.status.danger.fg, DARK_FOUNDATION_COLORS.status.danger.bg],
    ["info", DARK_FOUNDATION_COLORS.status.info.fg, DARK_FOUNDATION_COLORS.status.info.bg],
    ["neutral", DARK_FOUNDATION_COLORS.status.neutral.fg, DARK_FOUNDATION_COLORS.status.neutral.bg],
  ])("dark status %s fg on bg >= 4.5:1", (_name, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("dark theme tokens match tokens.css [data-app-theme=\"dark\"] block", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/styles/tokens.css"),
      "utf8",
    );
    const darkBlock = css.slice(css.indexOf('[data-app-theme="dark"]'));
    expect(darkBlock).toContain(`--background: ${DARK_FOUNDATION_COLORS.background};`);
    expect(darkBlock).toContain(`--surface: ${DARK_FOUNDATION_COLORS.surface};`);
    expect(darkBlock).toContain(`--text: ${DARK_FOUNDATION_COLORS.text};`);
    expect(darkBlock).toContain(`--primary: ${DARK_FOUNDATION_COLORS.primary};`);
    expect(darkBlock).toContain(`--focus-ring: ${DARK_FOUNDATION_COLORS.focusRing};`);
  });
});
