import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { Router, type IRouter } from "express";

import { logger } from "../lib/logger";

const router: IRouter = Router();

/** Liveness: the process is up and serving requests. */
router.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

/** Readiness: the process can reach its database. */
router.get("/readyz", async (_req, res) => {
  try {
    await db.execute(sql`select 1`);
    res.json({ status: "ready" });
  } catch (error) {
    logger.error({ err: error }, "Readiness check failed");
    res.status(503).json({ status: "unavailable" });
  }
});

export default router;
