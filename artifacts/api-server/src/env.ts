import path from "node:path";

import { config as loadEnv } from "dotenv";

/** Repository root, regardless of whether we run from src/ or dist/. */
export const ROOT_DIR = path.resolve(import.meta.dirname, "../../..");

// Root .env first, then an optional package-local .env can override it.
loadEnv({ path: path.join(ROOT_DIR, ".env") });
loadEnv({
  path: path.join(ROOT_DIR, "artifacts/api-server/.env"),
  override: true,
});

export const isProduction = process.env.NODE_ENV === "production";

const DEFAULT_SESSION_SECRET = "dev-only-insecure-secret-change-me";

/**
 * Express `trust proxy` accepts a hop count, a boolean or a subnet list.
 * Defaults to 0 (no proxy): a directly exposed API must never trust a
 * client-supplied X-Forwarded-For, otherwise per-IP rate limits are trivial to
 * bypass. Deployments behind nginx/Caddy/Cloudflare should set TRUST_PROXY to
 * the real number of hops (or a subnet list).
 */
function parseTrustProxy(value: string | undefined): boolean | number | string {
  if (value === undefined || value.trim() === "") return 0;
  const normalized = value.trim();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  const hops = Number(normalized);
  if (Number.isInteger(hops) && hops >= 0) return hops;
  return normalized;
}

export const appConfig = {
  port: Number(process.env.PORT ?? 8080),
  publicUrl: (
    process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 8080}`
  ).replace(/\/+$/, ""),
  sessionSecret: process.env.SESSION_SECRET ?? DEFAULT_SESSION_SECRET,
  authMode: process.env.AUTH_MODE ?? "dev",
  // Demo login is convenient in development, but must be explicitly enabled
  // when NODE_ENV=production so it can never leak into a real deployment.
  allowDevAuth:
    process.env.ALLOW_DEV_AUTH === "1" ||
    process.env.ALLOW_DEV_AUTH === "true",
  hasDefaultSessionSecret:
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET === DEFAULT_SESSION_SECRET,
  storageDir: path.isAbsolute(process.env.STORAGE_DIR ?? "")
    ? (process.env.STORAGE_DIR as string)
    : path.join(ROOT_DIR, process.env.STORAGE_DIR ?? ".data/uploads"),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB ?? 80) * 1024 * 1024,
  webDist: path.isAbsolute(process.env.WEB_DIST ?? "")
    ? (process.env.WEB_DIST as string)
    : path.join(
        ROOT_DIR,
        process.env.WEB_DIST ?? "artifacts/music-platform/dist",
      ),
  corsOrigins: (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
};

/**
 * Whether the public origin is served over HTTPS. Secure cookies, HSTS and
 * CSP `upgrade-insecure-requests` only make sense in that case.
 */
export const httpsEnabled = appConfig.publicUrl.startsWith("https://");

/** Dev-only login endpoints are available only when explicitly permitted. */
export const devAuthEnabled =
  appConfig.authMode === "dev" && (!isProduction || appConfig.allowDevAuth);
