#!/usr/bin/env node
/**
 * Read-only smoke verification for a deployed INFRAOS environment (Node 22+, built-in fetch).
 *
 * Usage:
 *   node scripts/smoke-deployed.mjs --api <apiOrigin> --web <webOrigin> [--ai <aiOrigin>] [--origin <allowedWebOrigin>]
 *
 * What each check proves (no credentials sent, no login attempted):
 *   1. API /api/v1/health returns 200 (retries every 5 s up to 90 s for free-tier cold starts; prints wake-up time).
 *   2. API /api/v1/ready returns 200 (MongoDB connection is ready).
 *   3. API /api/v1/public/summary returns 200 with valid JSON (public data path healthy).
 *   4. API /api/v1/auth/me without a token returns 401 (auth gate enforced).
 *   5. CORS preflight (OPTIONS): allowed web origin gets matching Access-Control-Allow-Origin + credentials;
 *      https://evil.example gets no Access-Control-Allow-Origin.
 *   6. Web / and /login return 200 and include required security headers (nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy).
 *   7. Web /dashboard without a session does not expose protected data (redirects to login or renders sign-in gate).
 *   8. Optional (--ai): AI /health returns 200 and unsigned GET /ready is rejected (401/403).
 *
 * Exit code: 0 if all checks PASS, 1 if any check FAILS or arguments are invalid.
 */

const HELP = `Usage:
  node scripts/smoke-deployed.mjs --api <apiOrigin> --web <webOrigin> [--ai <aiOrigin>] [--origin <allowedWebOrigin>]

Options:
  --api <url>     API origin, e.g. https://infraos-api.onrender.com (required)
  --web <url>     Web origin, e.g. https://infraos-web.onrender.com (required)
  --ai <url>      AI service origin, e.g. https://infraos-ai.onrender.com (optional)
  --origin <url>  Allowed browser origin for CORS test (defaults to --web)
  --help, -h      Show this help message
`;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--help" || k === "-h") return { help: true };
    if (k.startsWith("--")) {
      const val = argv[i + 1];
      if (!val || val.startsWith("--")) {
        throw new Error(`Missing value for ${k}`);
      }
      args[k.slice(2)] = val.replace(/\/+$/, "");
      i++;
    }
  }
  return args;
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} | ${name} | ${detail}`);
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function checkApiHealth(api) {
  const url = `${api}/api/v1/health`;
  const started = Date.now();
  const maxMs = 90_000;
  let lastReason = "no response";
  while (Date.now() - started <= maxMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (res.status === 200) {
        const elapsed = ((Date.now() - started) / 1000).toFixed(1);
        record("1. API /api/v1/health", true, `200 OK (wake-up ${elapsed}s)`);
        return;
      }
      lastReason = `HTTP ${res.status}`;
    } catch (err) {
      lastReason = err instanceof Error ? err.message : String(err);
    }
    if (Date.now() - started + 5_000 > maxMs) break;
    await sleep(5_000);
  }
  record("1. API /api/v1/health", false, `timed out after 90s (${lastReason})`);
}

async function checkApiReady(api) {
  try {
    const res = await fetch(`${api}/api/v1/ready`, { signal: AbortSignal.timeout(15_000) });
    record("2. API /api/v1/ready", res.status === 200, `HTTP ${res.status}`);
  } catch (err) {
    record("2. API /api/v1/ready", false, err instanceof Error ? err.message : String(err));
  }
}

async function checkPublicSummary(api) {
  try {
    const res = await fetch(`${api}/api/v1/public/summary`, { signal: AbortSignal.timeout(15_000) });
    let jsonOk = false;
    try {
      const data = await res.json();
      jsonOk = Boolean(data && typeof data === "object" && data.success === true);
    } catch {
      jsonOk = false;
    }
    record("3. API /api/v1/public/summary", res.status === 200 && jsonOk, `HTTP ${res.status}, validJson=${jsonOk}`);
  } catch (err) {
    record("3. API /api/v1/public/summary", false, err instanceof Error ? err.message : String(err));
  }
}

async function checkProtectedUnauth(api) {
  try {
    const res = await fetch(`${api}/api/v1/auth/me`, { signal: AbortSignal.timeout(15_000) });
    record("4. API /api/v1/auth/me unauth", res.status === 401, `HTTP ${res.status}`);
  } catch (err) {
    record("4. API /api/v1/auth/me unauth", false, err instanceof Error ? err.message : String(err));
  }
}

async function checkCors(api, allowedOrigin) {
  try {
    const okRes = await fetch(`${api}/api/v1/auth/me`, {
      method: "OPTIONS",
      headers: {
        Origin: allowedOrigin,
        "Access-Control-Request-Method": "GET",
      },
      signal: AbortSignal.timeout(15_000),
    });
    const acaoOk = okRes.headers.get("access-control-allow-origin");
    const acacOk = okRes.headers.get("access-control-allow-credentials");

    const badRes = await fetch(`${api}/api/v1/auth/me`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://evil.example",
        "Access-Control-Request-Method": "GET",
      },
      signal: AbortSignal.timeout(15_000),
    });
    const acaoBad = badRes.headers.get("access-control-allow-origin");

    const pass = acaoOk === allowedOrigin && acacOk === "true" && !acaoBad;
    record(
      "5. API CORS preflight",
      pass,
      `allowed=${acaoOk ?? "none"} creds=${acacOk ?? "none"}, evil=${acaoBad ?? "none"}`,
    );
  } catch (err) {
    record("5. API CORS preflight", false, err instanceof Error ? err.message : String(err));
  }
}

async function checkWebPublicAndHeaders(web) {
  const required = [
    ["x-content-type-options", "nosniff"],
    ["referrer-policy", "strict-origin-when-cross-origin"],
    ["x-frame-options", "deny"],
    ["permissions-policy", "geolocation=(self)"],
  ];
  for (const route of ["/", "/login"]) {
    try {
      const res = await fetch(`${web}${route}`, { signal: AbortSignal.timeout(20_000) });
      const missing = required
        .filter(([k, expectSub]) => !(res.headers.get(k) ?? "").toLowerCase().includes(expectSub))
        .map(([k]) => k);
      const ok = res.status === 200 && missing.length === 0;
      record(
        `6. Web ${route} & security headers`,
        ok,
        `HTTP ${res.status}${missing.length ? `, missing: ${missing.join(",")}` : ", headers OK"}`,
      );
    } catch (err) {
      record(`6. Web ${route} & security headers`, false, err instanceof Error ? err.message : String(err));
    }
  }
}

async function checkWebDashboardGate(web) {
  try {
    const res = await fetch(`${web}/dashboard`, {
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location") ?? "";
      record("7. Web /dashboard unauth gate", loc.includes("/login"), `redirect ${res.status} -> ${loc}`);
      return;
    }
    const html = await res.text();
    const hasAuthGate = /sign in|login|authenticating|checking session/i.test(html);
    const hasSecretLeak = /passwordHash|ACCESS_TOKEN_SECRET|MONGODB_URI/i.test(html);
    record(
      "7. Web /dashboard unauth gate",
      res.status === 200 && hasAuthGate && !hasSecretLeak,
      `HTTP ${res.status}, authGate=${hasAuthGate}, leak=${hasSecretLeak}`,
    );
  } catch (err) {
    record("7. Web /dashboard unauth gate", false, err instanceof Error ? err.message : String(err));
  }
}

async function checkAi(ai) {
  try {
    const h = await fetch(`${ai}/health`, { signal: AbortSignal.timeout(20_000) });
    const r = await fetch(`${ai}/ready`, { signal: AbortSignal.timeout(20_000) });
    const ok = h.status === 200 && (r.status === 401 || r.status === 403);
    record("8. AI /health & unsigned /ready", ok, `/health=${h.status}, unsigned /ready=${r.status}`);
  } catch (err) {
    record("8. AI /health & unsigned /ready", false, err instanceof Error ? err.message : String(err));
  }
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    console.error(HELP);
    process.exit(1);
  }
  if (args.help) {
    console.log(HELP);
    process.exit(0);
  }
  if (!args.api || !args.web) {
    console.error("Both --api and --web are required.\n" + HELP);
    process.exit(1);
  }
  const allowedOrigin = args.origin ?? args.web;

  await checkApiHealth(args.api);
  await checkApiReady(args.api);
  await checkPublicSummary(args.api);
  await checkProtectedUnauth(args.api);
  await checkCors(args.api, allowedOrigin);
  await checkWebPublicAndHeaders(args.web);
  await checkWebDashboardGate(args.web);
  if (args.ai) {
    await checkAi(args.ai);
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nSummary: ${results.length - failed}/${results.length} passed`);
  process.exit(failed > 0 ? 1 : 0);
}

void main();
