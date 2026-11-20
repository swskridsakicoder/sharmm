import pino from "pino";

import { isProduction } from "../env";

// pino-pretty is a dev-only dependency whose worker thread cannot be resolved
// from the bundled ESM entry (`pnpm start`). Keep pretty logs for `pnpm dev`
// (tsx loads the .ts sources directly) and use plain JSON everywhere else.
const prettyLogs = !isProduction && import.meta.url.endsWith(".ts");

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    "res.headers['set-cookie']",
  ],
  ...(prettyLogs
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "HH:MM:ss" },
        },
      }
    : {}),
});
