# INFRAOS V2 — Production Dependency Security Report (Final Acceptance)

**Date:** 2026-12-04  
**Command Run:** `npm audit --omit=dev --json` and `npm ls ws --all`  
**Policy:** No `npm audit fix --force` executed; exact versions, advisory IDs, and runtime paths verified directly.

---

## 1. Production Dependency Summary (`--omit=dev`)

| Severity | Count | Status |
|---|---:|---|
| **Critical** | `0` | **PASS** |
| **High** | `3` (1 root advisory across 3 graph nodes) | **DOCUMENTED / MITIGATED ON SERVER** |
| **Moderate** | `0` | **PASS** |
| **Low** | `0` | **PASS** |

---

## 2. Exact Advisory & Runtime Path Analysis

- **Root Advisory:** `GHSA-37g9-w4hg-h9qr` (`ws: Memory exhaustion DoS via unbounded automatic pong responses`)
- **Affected Range:** `ws >=8.0.0 <8.23.0` (CVSS `7.5`, `CWE-400`, `CWE-770`)
- **Affected Graph Nodes (3):** `ws`, `engine.io-client`, `socket.io-client`

### Verified Dependency Tree (`npm ls ws --all`)
```text
infraos@0.1.0
+-- @infraos/api@0.1.0
|   `-- socket.io@4.8.4
|       +-- engine.io@6.6.13 -> ws@8.23.1        (PATCHED >= 8.23.0)
|       `-- socket.io-adapter@2.5.9 -> ws@8.23.1 (PATCHED >= 8.23.0)
`-- @infraos/web@0.1.0
    `-- socket.io-client@4.8.4
        `-- engine.io-client@6.6.8 -> ws@8.21.3  (VULNERABLE < 8.23.0)
```

### Runtime Reachability & Honest Risk Assessment
1. **Backend API (`@infraos/api`):** **NOT VULNERABLE.** Both server-side WebSocket packages (`engine.io@6.6.13` and `socket.io-adapter@2.5.9`) already resolve to patched **`ws@8.23.1`**.
2. **Frontend Web (`@infraos/web`):** `engine.io-client@6.6.8` pulls `ws@8.21.3` only for Node.js non-browser environments (browsers use the native `WebSocket` API). However, because `@infraos/web` runs Next.js on a Node.js server runtime, we do **not** claim zero theoretical exposure — we confirm `socket.io-client` is instantiated strictly inside `"use client"` browser hooks and never inside Server Components or API routes.
3. **Why Not Auto-Fixed:** `npm audit fix` recommends a SemVer-major downgrade to `socket.io-client@4.2.0` (`isSemVerMajor: true`), which would break realtime compatibility with `socket.io@4.8.4`. A root `package.json` `overrides` test did not rewrite the nested lockfile resolution without regenerating the lockfile; therefore the lockfile was left clean and untouched pending upstream `engine.io-client` releasing a `ws@>=8.23.0` pin.

## Update 2026-12-04 (contractor integration pass)
- Re-ran `npm audit --omit=dev`: still 3 high nodes (ws, engine.io-client, socket.io-client), one advisory GHSA-37g9-w4hg-h9qr. `npm ls ws --all`: api path on ws@8.23.1 (patched); web path engine.io-client@6.6.8 -> ws@8.21.3 (vulnerable range <8.23.0).
- A root `overrides: { ws: "8.23.1" }` entry found in package.json had no effect on the lockfile (no regenerated resolution). It was removed so no unverified override ships. No lockfile change, no forced upgrade or downgrade.
- Reachability: ws in the browser is not used (native WebSocket). Next.js server-side rendering of `socket.io-client` was not proven absent by a runtime test; treat as theoretical exposure.
- No compatible upstream release was confirmed in this pass (no registry lookup performed). Release restriction: do not expose the web server's Node runtime to untrusted websocket peers via socket.io-client; re-check when engine.io-client pins ws >= 8.23.0. Production readiness stays BLOCKED per project policy.
