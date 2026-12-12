import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT || 3100);
const baseURL = process.env.E2E_BASE_URL || `http://127.0.0.1:${port}`;
const skipSeed = process.env.E2E_SKIP_SEED === "1";
const seed = skipSeed ? "" : "tsx scripts/reset.ts && tsx scripts/seed.ts && tsx scripts/seed-e2e.ts && ";
const command = process.env.E2E_BASE_URL
  ? "echo 'external server'"
  : `${seed}npm run build && next start --hostname 127.0.0.1 --port ${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    viewport: { width: 1440, height: 900 },
    actionTimeout: 20_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      ...process.env,
      DATABASE_URL: "",
      PGLITE_DIR: ".data/e2e-pgdata",
      STORAGE_DIR: ".data/e2e-uploads",
      E2E_ADMIN_EMAIL: process.env.E2E_ADMIN_EMAIL || "e2e-admin@portfolio.local",
      E2E_ADMIN_PASSWORD: process.env.E2E_ADMIN_PASSWORD || "e2e-admin12345",
      E2E_FIXTURE_PASSWORD: process.env.E2E_FIXTURE_PASSWORD || "fixture12345",
    },
  },
});
