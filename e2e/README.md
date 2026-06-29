# E2E smoke test

A single Playwright smoke test that drives the **real** dashboard + API through
the critical happy path:

> **login → add a product → record + receive a purchase → see it in the expiry report**

It exercises auth, tenant scoping, a transactional write path (purchase →
goods receipt → batch), and a report read path. If it passes, the spine of the
system is intact end-to-end.

## Prerequisites (the full stack must be running)

1. **MongoDB as a replica set** (even single-node) — the purchase-receipt step
   uses a transaction and fails on a standalone `mongod`:
   ```bash
   mongod --replSet rs0 --dbpath <data-dir>      # then once: mongosh → rs.initiate()
   ```
2. **API** (`medipos-server`) on `:3000`:
   ```bash
   cd ../medipos-server && npm run dev
   ```
3. The **dashboard** dev server is started automatically by Playwright
   (`webServer` in `playwright.config.ts`); it reuses one already running on
   `:5174` if present.

## Run

```bash
npm run test:e2e        # headless
npm run test:e2e:ui     # Playwright UI mode (watch/debug)
```

First run only: `npx playwright install chromium` to fetch the browser.

## How it works

- **`global-setup.ts`** seeds a fresh, isolated tenant per run via the public/
  owner API (`create-tenant` → register owner → create a branch + supplier) and
  writes the owner credentials to `e2e/.seed/seed.json` (gitignored). Each run
  uses a unique phone/tenant, so re-runs never collide.
- **`smoke.spec.ts`** logs in through the UI with those credentials and walks the
  journey, asserting on toasts and table cells.

## Config / overrides

- `E2E_BASE_URL` — dashboard URL (default `http://localhost:5174`)
- `E2E_API_URL` — API base incl. `/api/v1` (default `http://localhost:3000/api/v1`)

Artifacts (`test-results/`, `playwright-report/`) and the seed file are
gitignored.
