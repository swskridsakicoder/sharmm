import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env and point it at a Postgres database.",
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_SIZE ?? 10),
});

// An idle client that loses its connection (a database restart, a dropped
// proxy) surfaces as an `error` event on the pool. Without a listener Node
// treats it as unhandled and kills the whole API process, so log and let the
// pool discard the broken client.
pool.on("error", (error) => {
  console.error("[db] idle client error:", error.message);
});

export const db = drizzle(pool, { schema });

export * from "./schema";
export { schema };
