import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  nextThemeForKey,
  THEME_SWITCH_COPY,
  ThemeSwitch,
} from "./theme-switch";

describe("ThemeSwitch (Phase 5b)", () => {
  it("renders an accessible radiogroup with Light, Dark, and System options", () => {
    const html = renderToStaticMarkup(
      React.createElement(ThemeSwitch, { value: "dark", locale: "en" }),
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain(`aria-label="${THEME_SWITCH_COPY.en.groupLabel}"`);
    expect(html).toContain('data-theme-option="light"');
    expect(html).toContain('data-theme-option="dark"');
    expect(html).toContain('data-theme-option="system"');
    expect(html).toContain('role="radio"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain("Light");
    expect(html).toContain("Dark");
    expect(html).toContain("System");
  });

  it("renders Sinhala and Tamil labels when locale is si or ta", () => {
    const siHtml = renderToStaticMarkup(
      React.createElement(ThemeSwitch, { value: "light", locale: "si" }),
    );
    expect(siHtml).toContain(THEME_SWITCH_COPY.si.light);
    expect(siHtml).toContain(THEME_SWITCH_COPY.si.dark);
    expect(siHtml).toContain(THEME_SWITCH_COPY.si.system);

    const taHtml = renderToStaticMarkup(
      React.createElement(ThemeSwitch, { value: "system", locale: "ta" }),
    );
    expect(taHtml).toContain(THEME_SWITCH_COPY.ta.light);
    expect(taHtml).toContain(THEME_SWITCH_COPY.ta.dark);
    expect(taHtml).toContain(THEME_SWITCH_COPY.ta.system);
  });

  it("supports keyboard roving navigation with Arrow, Home, and End keys", () => {
    expect(nextThemeForKey("light", "ArrowRight")).toBe("dark");
    expect(nextThemeForKey("dark", "ArrowRight")).toBe("system");
    expect(nextThemeForKey("system", "ArrowRight")).toBe("light");
    expect(nextThemeForKey("light", "ArrowLeft")).toBe("system");
    expect(nextThemeForKey("system", "Home")).toBe("light");
    expect(nextThemeForKey("light", "End")).toBe("system");
    expect(nextThemeForKey("light", "Enter")).toBeNull();
  });
});
