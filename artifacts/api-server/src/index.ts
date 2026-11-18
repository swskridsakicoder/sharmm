import "./env";

import app from "./app";
import {
  appConfig,
  devAuthEnabled,
  httpsEnabled,
  isProduction,
} from "./env";
import { logger } from "./lib/logger";

if (isProduction && appConfig.hasDefaultSessionSecret) {
  logger.fatal(
    "SESSION_SECRET is not set. Refusing to start in production with the insecure default secret.",
  );
  process.exit(1);
}

if (appConfig.authMode === "dev" && !devAuthEnabled) {
  logger.warn(
    "AUTH_MODE=dev is disabled in production because ALLOW_DEV_AUTH is not set. Demo sign-in endpoints return 404.",
  );
} else if (appConfig.authMode === "dev" && appConfig.hasDefaultSessionSecret) {
  logger.warn(
    "AUTH_MODE=dev with the default SESSION_SECRET. Never use this configuration in production.",
  );
}

if (isProduction && !httpsEnabled) {
  logger.warn(
    "PUBLIC_URL is not HTTPS: Secure cookies, HSTS and CSP upgrade-insecure-requests are disabled. Set PUBLIC_URL to the https:// origin in production.",
  );
}

if (isProduction && devAuthEnabled) {
  logger.warn(
    "ALLOW_DEV_AUTH is enabled in production: passwordless demo accounts are reachable. Disable it for real deployments.",
  );
}

const server = app.listen(appConfig.port, (error?: Error) => {
  if (error) {
    logger.error({ err: error }, "Failed to start server");
    process.exit(1);
  }
  logger.info(
    { port: appConfig.port, env: process.env.NODE_ENV ?? "development" },
    "тише. API listening",
  );
});

function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled rejection");
});
