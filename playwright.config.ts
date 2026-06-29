import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke E2E config. Drives a real browser against the running dashboard + API.
 *
 * Requirements (see e2e/README.md):
 *  - `medipos-server` running on :3000 with MongoDB as a replica set
 *    (the purchase-receipt step uses a transaction).
 *  - The dashboard dev server is started automatically by `webServer` below.
 *
 * Override hosts with E2E_BASE_URL (dashboard) and E2E_API_URL (api/v1 base).
 */
const DASHBOARD_URL = process.env.E2E_BASE_URL ?? 'http://localhost:5174';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: DASHBOARD_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Auto-start the dashboard; reuse it if already running locally.
  webServer: {
    command: 'npm run dev',
    url: DASHBOARD_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
