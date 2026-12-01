import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  APP_THEME_ATTR,
  applyAppThemeToRoot,
  clearAppThemeFromRoot,
  readWorkspaceTheme,
  resolveWorkspaceTheme,
  setWorkspaceTheme,
} from "./workspace-preferences";

type MockStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear: () => void;
};

function createMockStorage(): MockStorage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

function createMockRoot() {
  const attrs = new Map<string, string>();
  const style = {
    colorScheme: "",
    removeProperty: (prop: string) => {
      if (prop === "color-scheme") style.colorScheme = "";
    },
  };
  const root = {
    style,
    setAttribute: (k: string, v: string) => {
      attrs.set(k, v);
    },
    getAttribute: (k: string) => attrs.get(k) ?? null,
    removeAttribute: (k: string) => {
      attrs.delete(k);
    },
  };
  return { root, attrs, style };
}

describe("workspace theme preferences (Phase 5b)", () => {
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;

  beforeEach(() => {
    const storage = createMockStorage();
    const { root } = createMockRoot();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: storage,
        dispatchEvent: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        matchMedia: vi.fn().mockReturnValue({
          matches: false,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }),
      },
    });
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: { documentElement: root },
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: origWindow,
    });
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: origDocument,
    });
  });

  it("defaults to light when nothing is stored", () => {
    expect(readWorkspaceTheme()).toBe("light");
    expect(resolveWorkspaceTheme("light", false)).toBe("light");
    expect(resolveWorkspaceTheme("light", true)).toBe("light");
  });

  it("persists light, dark, and system choices to localStorage", () => {
    setWorkspaceTheme("dark");
    expect(readWorkspaceTheme()).toBe("dark");
    expect(resolveWorkspaceTheme("dark", false)).toBe("dark");

    setWorkspaceTheme("system");
    expect(readWorkspaceTheme()).toBe("system");

    setWorkspaceTheme("light");
    expect(readWorkspaceTheme()).toBe("light");
  });

  it("follows prefers-color-scheme when set to system", () => {
    expect(resolveWorkspaceTheme("system", true)).toBe("dark");
    expect(resolveWorkspaceTheme("system", false)).toBe("light");
  });

  it("falls back cleanly to light when localStorage throws", () => {
    const win = globalThis.window as unknown as { localStorage: MockStorage };
    win.localStorage.getItem = () => {
      throw new Error("storage blocked");
    };
    win.localStorage.setItem = () => {
      throw new Error("storage blocked");
    };
    expect(readWorkspaceTheme()).toBe("light");
    expect(() => setWorkspaceTheme("dark")).not.toThrow();
  });

  it("sets and clears data-app-theme and color-scheme on documentElement cleanly", () => {
    const root = globalThis.document.documentElement;
    applyAppThemeToRoot("dark");
    expect(root.getAttribute(APP_THEME_ATTR)).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");

    applyAppThemeToRoot("light");
    expect(root.getAttribute(APP_THEME_ATTR)).toBe("light");
    expect(root.style.colorScheme).toBe("light");

    applyAppThemeToRoot("dark");
    clearAppThemeFromRoot();
    expect(root.getAttribute(APP_THEME_ATTR)).toBeNull();
    expect(root.style.colorScheme).toBe("");
  });

  it("never wires dark theme root into public, landing, portal, or auth routes", () => {
    const publicAndAuthFiles = [
      "src/app/layout.tsx",
      "src/app/page.tsx",
      "src/app/login/page.tsx",
      "src/app/register/page.tsx",
      "src/app/forgot-password/page.tsx",
      "src/app/reset-password/page.tsx",
    ];
    for (const rel of publicAndAuthFiles) {
      const full = path.join(process.cwd(), rel);
      if (!fs.existsSync(full)) continue;
      const src = fs.readFileSync(full, "utf8");
      expect(src, `${rel} must not mount authenticated dark theme`).not.toContain(
        "useAuthenticatedThemeRoot",
      );
      expect(src, `${rel} must not set data-app-theme`).not.toContain(
        "data-app-theme",
      );
    }

    const appShellSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/shell/app-shell.tsx"),
      "utf8",
    );
    expect(appShellSrc).toContain("useAuthenticatedThemeRoot()");
  });
});
