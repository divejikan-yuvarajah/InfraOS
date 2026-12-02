# INFRAOS V2 — Dependency & Supply-Chain Security Report (Post-Hardening)

**Date:** 2026-12-03  
**Remediation Executed:** Safe non-breaking `npm audit fix` (NO `--force` used; zero major framework migrations; zero advisories suppressed or hidden).  
**Runtime Baseline:** Node.js `v24.10.0` (`>=22.0.0`), Next.js `16.4.6`, React `19`, Express `5.2.1`, Mongoose `8.x` (patched), Zod `4.x` (patched), Python `3.13.7` (`.venv` pytest `9.2.0`).

---

## 1. Before vs. After Remediation Summary

| Scope | Before (`npm audit`) | After (`npm audit fix`) | Eliminated |
|---|---:|---:|---:|
| **Production (`--omit=dev`)** | **22** (`1` critical, `13` high, `8` moderate) | **3** (`0` critical, `3` high, `0` moderate) | **19 / 22 (86.4%) — 0 Critical** |
| **All Dependencies (dev + prod)** | **33** (`3` critical, `15` high, `15` moderate) | **6** (`2` critical dev-only, `3` high, `1` moderate dev-only) | **27 / 33 (81.8%)** |

---

## 2. Advisories Resolved in Final Hardening (19 Production + 8 Dev)
- **`cross-spawn` (CRITICAL):** Patched to non-vulnerable release.
- **`mongoose` (HIGH — 4 GHSAs: `GHSA-gg4r-jv3p-qx3c`, `GHSA-wr5m-5jph-8m96`, `GHSA-8332-j7wj-wjw4`, `GHSA-6972-9mcm-vhwj`):** Patched within `^8.x`; verified against live `MongoMemoryReplSet` API integration suite.
- **`zod` (HIGH — `GHSA-mrhx-c7xc-m3w5`):** Patched within `^4.x`; verified against Web & API suites.
- **`body-parser` (HIGH), `undici` (HIGH — 8 GHSAs), `systeminformation` (HIGH), `shadcn` / `@shadcn/registry` / `@modelcontextprotocol/sdk` (HIGH), `engine.io` (HIGH), `socket.io-adapter` (HIGH):** All patched non-breakingly.
- **`qs`, `hono`, `@hono/node-server`, `minimatch`, `fast-uri`, `ip-address`, `ts-morph`, `@ts-morph/common`, `vite`:** All patched non-breakingly.
- **`next@16.4.6`:** `0` reported advisories.

---

## 3. Remaining Advisories (Requiring Breaking Major Upgrades — Intentionally NOT Forced)

| Package | Severity | Advisory | Dependency Path | Scope & Reachability | Why Not Auto-Fixed | Recommended Remediation |
|---|---|---|---|---|---|---|
| `ws` (`8.0.0 - 8.22.2`) via `engine.io-client` -> `socket.io-client` | **High** | `GHSA-37g9-w4hg-h9qr` (unbounded automatic pong DoS) | `@infraos/web` -> `socket.io-client` -> `engine.io-client` -> `ws` | **Prod transitive, browser-unreachable:** In browsers, `engine.io-client` uses native `window.WebSocket`, not Node `ws`. Only reachable if `socket.io-client` runs inside Node SSR. | `npm audit fix --force` downgrades `socket.io-client` to `4.2.0` (breaking downgrade) | Track upstream `engine.io-client` / `ws >=8.22.3` release; do not downgrade to `4.2.0` |
| `tinypool` (`<=2.1.1`) via `vitest@3.2.7` | **Critical** | `GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr` | `devDependencies` -> `vitest` -> `tinypool` | **Dev/CI test runner only** — never shipped in production bundles or runtime | Requires breaking major upgrade `vitest@3 -> 5.1.2` | Plan dedicated `vitest@5` migration PR with owner approval |
| `@vitest/mocker` (`<=4.1.11`) via `vitest@3.2.7` | **Moderate** | `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8` | `devDependencies` -> `vitest` -> `@vitest/mocker` | **Dev/CI test runner only** — never shipped in production | Requires breaking major upgrade `vitest@3 -> 5.1.2` | Resolve alongside `vitest@5` migration PR |
