import { describe, expect, it } from "vitest";

import { createCorsOriginValidator, isAllowedOrigin } from "../src/shared/http/origin.js";

describe("Phase 6 Part C: shared strict origin allowlist", () => {
  it("allows exact configured origin", () => {
    expect(
      isAllowedOrigin("https://infraos.gov.lk", {
        configuredOrigin: "https://infraos.gov.lk",
        nodeEnv: "production",
      }),
    ).toBe(true);
  });

  it("rejects disallowed origin", () => {
    expect(
      isAllowedOrigin("https://evil.example", {
        configuredOrigin: "https://infraos.gov.lk",
        nodeEnv: "production",
      }),
    ).toBe(false);
  });

  it("rejects empty configured origin in production and never falls back to allow-all", () => {
    expect(
      isAllowedOrigin("https://infraos.gov.lk", {
        configuredOrigin: "",
        nodeEnv: "production",
      }),
    ).toBe(false);
    expect(
      isAllowedOrigin("http://localhost:3000", {
        configuredOrigin: "   ",
        nodeEnv: "development",
      }),
    ).toBe(false);
  });

  it("rejects wildcard * configured origin", () => {
    expect(
      isAllowedOrigin("https://infraos.gov.lk", {
        configuredOrigin: "*",
        nodeEnv: "production",
      }),
    ).toBe(false);
    expect(
      isAllowedOrigin("http://localhost:3000", {
        configuredOrigin: "*",
        nodeEnv: "development",
      }),
    ).toBe(false);
  });

  it("preserves dev-only localhost <-> 127.0.0.1 alias and disables it in production", () => {
    expect(
      isAllowedOrigin("http://127.0.0.1:3000", {
        configuredOrigin: "http://localhost:3000",
        nodeEnv: "development",
      }),
    ).toBe(true);
    expect(
      isAllowedOrigin("http://localhost:3000", {
        configuredOrigin: "http://127.0.0.1:3000",
        nodeEnv: "development",
      }),
    ).toBe(true);
    expect(
      isAllowedOrigin("http://127.0.0.1:3000", {
        configuredOrigin: "http://localhost:3000",
        nodeEnv: "production",
      }),
    ).toBe(false);
  });

  it("createCorsOriginValidator respects allowMissingOrigin flag", () => {
    const strict = createCorsOriginValidator({
      configuredOrigin: "https://infraos.gov.lk",
      nodeEnv: "production",
      allowMissingOrigin: false,
    });
    const http = createCorsOriginValidator({
      configuredOrigin: "https://infraos.gov.lk",
      nodeEnv: "production",
      allowMissingOrigin: true,
    });

    strict(undefined, (_err, allow) => expect(allow).toBe(false));
    http(undefined, (_err, allow) => expect(allow).toBe(true));
    strict("https://infraos.gov.lk", (_err, allow) => expect(allow).toBe(true));
    strict("https://other.example", (_err, allow) => expect(allow).toBe(false));
  });
});
