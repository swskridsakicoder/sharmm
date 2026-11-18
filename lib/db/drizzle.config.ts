import path from "node:path";

import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Root `.env` first, then a package-local `.env` may override it.
config({ path: path.resolve(process.cwd(), "../../.env") });
config({ path: path.resolve(process.cwd(), ".env"), override: true });

const url =
  process.env.DATABASE_URL ??
  "postgresql://tishe:tishe@localhost:5432/tishe";

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
