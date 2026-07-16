import { defineConfig, devices } from "@playwright/test"

/**
 * E2E tests. First run: `npx playwright install chromium`.
 * Uses the dev server (started automatically if not running).
 * Credentials come from E2E_EMAIL / E2E_PASSWORD env vars.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    viewport: { width: 390, height: 844 }, // mobile-first, like real usage
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
