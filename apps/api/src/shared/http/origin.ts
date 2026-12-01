import { env } from "../../config/env.js";

export type OriginCheckOptions = {
  configuredOrigin?: string;
  nodeEnv?: string;
};

/**
 * Strict single-origin allowlist shared by Express CORS, auth CSRF checks, and Socket.IO.
 * Rejects wildcard (`*`), rejects empty configuration, requires exact match, and preserves
 * the dev-only `localhost:3000` <-> `127.0.0.1:3000` alias.
 */
export function isAllowedOrigin(
  origin: string | undefined,
  opts?: OriginCheckOptions,
): boolean {
  const configured = (opts?.configuredOrigin ?? env.FRONTEND_ORIGIN ?? "").trim();
  const nodeEnv = opts?.nodeEnv ?? env.NODE_ENV;
  if (!configured || configured === "*") return false;
  if (!origin) return false;
  if (origin === configured) return true;
  if (nodeEnv === "development") {
    if (
      (configured === "http://localhost:3000" && origin === "http://127.0.0.1:3000") ||
      (configured === "http://127.0.0.1:3000" && origin === "http://localhost:3000")
    ) {
      return true;
    }
  }
  return false;
}

export function createCorsOriginValidator(
  opts?: OriginCheckOptions & { allowMissingOrigin?: boolean },
): (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
) => void {
  const allowMissing = opts?.allowMissingOrigin ?? false;
  return (origin, callback) => {
    if (!origin) {
      return callback(null, allowMissing);
    }
    return callback(null, isAllowedOrigin(origin, opts));
  };
}
