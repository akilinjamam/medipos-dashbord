# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands (run from `medipos-dashboard/`)

```bash
npm run dev          # Vite dev server → http://localhost:5174
npm run build        # tsc -b && vite build → dist/
npm run typecheck    # tsc --noEmit (run before commits)
npm run lint         # eslint (--max-warnings 0; must be clean)
npm run format       # prettier --write src/**/*.{ts,tsx,css}
npm test             # vitest run (unit + RTL, 35 tests)
npm run test:watch   # vitest interactive
npm run test:e2e     # Playwright smoke suite (needs server on :3000)
npm run test:e2e:ui  # Playwright with UI mode
```

To run a single Vitest test file: `npx vitest run src/features/auth/authSlice.test.ts`

## Architecture

### State & API layer

- **Redux store** (`src/app/store.ts`): two hand-authored slices (`auth`, `ui`) plus the RTK Query cache.
- **RTK Query base** (`src/services/api.ts`): single `createApi` instance; all per-resource endpoint slices (`productApi.ts`, `batchApi.ts`, …) inject into it via `api.injectEndpoints`. The base query wraps a `Mutex` for single-flight silent token refresh — on 401 it calls `POST /auth/refresh` once, stores the new access token in `authSlice`, then replays the original request. If refresh fails, `loggedOut()` is dispatched.
- **Access token** lives in memory in `authSlice` only — never `localStorage`. On a hard reload, `useAuthBootstrap` silently re-acquires it via `/auth/refresh` before rendering the app.

### Auth flow

`useAuthBootstrap` (called once in `App.tsx`):
1. Calls `POST /auth/refresh` (httpOnly cookie sent automatically).
2. On success → `credentialsReceived` + calls `/auth/me` + `/tenants/me` to populate user and tenant (including plan).
3. Sets `status: 'authenticated' | 'unauthenticated'`.  
`BootSplash` holds the render until status resolves.

Login rejects `cashier` role — this app is owners/managers only.

### Feature & role gating

Two parallel gating systems that mirror the server:
- **Plan features**: `PLAN_FEATURES` map in `src/features/auth/planFeatures.ts` (single source, no scattered `if (plan===...)`). Use `<FeatureGate feature="smsAlerts">` / `useFeature('apiAccess')`. This is UI-only — the server enforces independently.
- **Role gating**: `<RequireRole roles={['owner','manager']}>` / `useHasRole()`. Cashier is blocked at login, but owner/manager distinctions matter inside the app (profit/loss, staff, token management).
- **Nav filtering** (`src/components/layout/navConfig.ts`): nav items declare optional `roles` and `feature` fields; `Sidebar` filters at render time.

### Page & routing pattern

Pages live in `src/pages/` (one folder per resource). Each resource has a matching API slice in `src/services/`. Forms use react-hook-form + zod, with schemas mirroring the server's `*.validation.ts` shapes. Server errors (`ApiError`/Zod) are mapped in `src/lib/apiError.ts` and surfaced via `sonner` toasts.

### Data tables

Server-side pagination (`{ data, total, page, limit }`). Sortable columns use `useTableSort` hook + `<SortableHead>` (tri-state: asc → desc → off). The server allow-lists `sortBy`/`sortDir` per endpoint — don't add sort params the server doesn't accept. TanStack Table is installed but no full wrapper exists; current pattern is plain shadcn `<Table>` + `<DataTablePagination>`.

### Branch scoping

`uiSlice.selectedBranchId` (persisted to `localStorage`) is the global branch scope. `useSelectedBranch()` returns it. Multi-resource pages (batches, sales, reports, purchases, transfers) pass it as a query param. The `<BranchSwitcher>` in the topbar is hidden for single-branch tenants and resets if the selected branch disappears.

## Key conventions

- `@/` path alias maps to `src/`.
- `cn()` from `src/lib/utils.ts` (clsx + tailwind-merge) for conditional classes.
- All API types (`PublicUser`, `Tenant`, `Product`, …) live in `src/types/api.ts` — these mirror server model shapes; keep them in sync when the server changes.
- `env.apiBaseUrl` (from `src/lib/env.ts`) is the only place `VITE_API_URL` is read.
- Forms with optional numeric fields: map empty string → `undefined` before `z.coerce.number()` (learned from the `unitsPerBox`/`reorderLevel` bug; see PROGRESS.md).

## Test setup

- Unit/RTL tests: Vitest + jsdom, `src/test/setup.ts` (imports jest-dom, stubs `matchMedia`). `src/test/utils.tsx` exports a `renderWithProviders` helper that wraps components in the real Redux store.
- Tests live in `src/**/*.{test,spec}.{ts,tsx}` — Playwright's `e2e/` dir is excluded from Vitest collection.
- E2E: Playwright (`e2e/`). `global-setup.ts` seeds a tenant via the API; `smoke.spec.ts` runs login → product create → purchase receive → expiry report. Needs `medipos-server` on `:3000` as a replica set (transactions). Status: scaffolded but not yet verified green.

## Current state

All feature phases (0–3) are implemented. Remaining items:
- Smoke E2E needs a final run to confirm green after the product-form fix.
- TanStack data-table wrapper is optional polish.
- Nginx/aaPanel deploy config deferred.
- Server-side: SSLCommerz `?payment=` redirect still needed to close the subscription return loop.
