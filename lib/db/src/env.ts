import path from "node:path";

import { config } from "dotenv";

// Load the repo-root .env before the db module reads process.env.
config({ path: path.resolve(process.cwd(), "../../.env") });
config({ path: path.resolve(process.cwd(), ".env"), override: true });
