# MediPOS Dashboard — Progress

Snapshot of `TASKS.md` status as of **2026-06-24**.
Legend: ✅ done · 🟡 partial · ⬜ not started

> Verification: `npm run build` (tsc + vite) ✅, `npm run lint` ✅, `npm test` (35 tests) ✅.

---

## Phase 0 — Project scaffold & foundations

| Status | Task |
|---|---|
| ✅ | Vite + React + TypeScript (SWC) |
| ✅ | Tailwind CSS (+ `tailwindcss-animate`) |
| ✅ | shadcn-style UI (`components.json`, `@/components/ui`, `cn()`, `@/*` alias) |
| ✅ | framer-motion, react-hook-form, zod, @hookform/resolvers |
| ✅ | Redux Toolkit + react-redux store, typed hooks |
| ✅ | RTK Query base API (`/api/v1`, `credentials:'include'`, Bearer, tag invalidation) |
| ✅ | React Router authenticated layout + route-level role guards |
| ✅ | Recharts for reports/BI |
| 🟡 | Data-table primitive — shadcn `table` + server-side `DataTablePagination`; TanStack Table installed but no full wrapper yet |
| ✅ | ESLint + Prettier, `.env.example` (`VITE_API_URL`) |
| ✅ | Shared TS API types mirroring server models |

## Phase 1 — Auth, shell & dashboard home (Silver MVP)

| Status | Task |
|---|---|
| ✅ | Login (`POST /auth/login`) — rejects `cashier` role |
| ✅ | Access token in memory; silent refresh on 401 (single-flight mutex) |
| ✅ | Hydrate on boot (`/auth/me` + `/tenants/me` for plan/tenant — endpoint added server-side) |
| ✅ | Logout (`POST /auth/logout`) + cache reset |
| ✅ | App shell: collapsible sidebar, mobile drawer, topbar (tenant name, plan badge, branch switcher, user menu), toasts, **breadcrumbs** (route-derived, nav-label-driven) |
| ✅ | Role-based nav (role + plan-feature filtered) |
| ✅ | Home dashboard (`/reports/dashboard`) — KPI cards, low-stock/expiry, receivable/payable, top movers, Recharts trend |

## Phase 1 — Product & batch management (Silver MVP)

| Status | Task |
|---|---|
| ✅ | Products CRUD — list w/ search + category filter + pagination, create/edit dialog (RHF + zod) |
| ✅ | Batches / stock-in (`/batches` Stock tab) — list w/ product/branch/in-stock filters, stock-in create + edit + delete (owner/manager, with confirm) |
| ✅ | Near-expiry view (Near expiry tab) — 30/60/90-day filters, branch filter, value-at-risk |
| ✅ | Low-stock view (Low stock tab) — on-hand vs `reorderLevel`, shortfall badges |
| ✅ | FEFO inspector (FEFO tab) — read-only allocation preview per product/branch/qty |

## Phase 1 — Sales & basic reports (Silver MVP)

| Status | Task |
|---|---|
| ✅ | Sales history (`/sales` Sales tab) — date/branch/payment filters, side-drawer detail, invoice PDF |
| ✅ | Returns log (`/sales` Returns tab) — date/branch filters + return detail drawer |
| ✅ | Sales report (`/reports` Sales tab) — KPIs + per-day table + PDF export |
| ✅ | Profit/Loss report (`/reports` Profit/Loss tab, owner-only) — KPIs + revenue/profit bar chart |
| ✅ | Fast/slow movers + expiry report (`/reports` Movers & Expiry tabs) |
| ✅ | Manual summary rebuild (`/reports`, owner) — date-picker dialog |

## Phase 1.5 — Subscription & billing

| Status | Task |
|---|---|
| ✅ | Current plan view (`/subscriptions/me`) — plan, status badge, expiry, branch/user limits |
| ✅ | Plan upgrade/downgrade — Silver/Gold/Platinum comparison cards, owner-gated actions |
| ✅ | Payment init (SSLCommerz) — `initiate` → redirect to gateway; 503 falls back to direct `change-plan` |
| ✅ | Subscription status / expiry banners — global `<SubscriptionBanner>` (past-due / canceled / ≤7-day expiry + `?payment=` return) |
| — | Webhook/IPN is server-side only (no UI) |

> Note: payment-return handling reads a `?payment=success\|fail\|cancel` query param.
> The server's SSLCommerz return URLs point at the API; a server-side redirect to
> the dashboard carrying that param is still needed to close the loop (see TASKS).

## Phase 2 — Multi-branch, staff, suppliers, purchasing (Gold)

| Status | Task |
|---|---|
| ✅ | Branches CRUD — list w/ plan-limit usage, create/edit dialog, main-branch flag |
| ✅ | Users/staff CRUD — role+branch, password set/reset, soft-delete (owner), reactivate, `userLimit` seat counter |
| ✅ | Suppliers CRUD + due settlement (shared `<SettleDueDialog>`, total-payable summary) |
| ✅ | Purchase orders — multi-line PO form (RHF `useFieldArray`), branch/supplier/status filters |
| ✅ | Goods receipt (transactional) — receive/cancel from PO detail drawer; invalidates Batch + Supplier caches |
| ✅ | Branch switcher / scoping — global topbar `<BranchSwitcher>` (persisted via `uiSlice` + `useSelectedBranch`) scopes batches/sales/reports/purchases/transfers; hidden for single-branch tenants |
| ✅ | Customers & due ledger — search + has-due filter, settle due, total-receivable summary |
| ✅ | SMS / notifications (Gold+ `smsAlerts`) — manual expiry-alert + due-reminder triggers |

> Customer **prescription history** read/export is Platinum (Phase 3) — deferred.

## Phase 3 — Platinum

| Status | Task |
|---|---|
| ✅ | Cross-branch stock transfer (`/transfers`) — source-batch → dest-branch form, history log |
| ✅ | BI dashboard (advanced charts) — fixed home dashboard to the real `/reports/dashboard` shape; sales+profit area trend (from `/reports/sales`), horizontal top-movers bar chart |
| ✅ | Prescription history (Platinum-gated) — per-customer drawer (view + add + CSV export) on Customers |
| ✅ | API access / tokens (`/api-tokens`, owner-only, `apiAccess`) — issue (show-once secret + copy), list, revoke |
| ✅ | White-labeling (`/branding`, Platinum) — branding form + live invoice preview |

## Cross-cutting / polish

| Status | Task |
|---|---|
| ✅ | Plan-feature gating helper (`<FeatureGate>` / `useFeature` + `PLAN_FEATURES` mirror) |
| ✅ | Role gating helper (`<RequireRole>` / `useHasRole`) |
| ✅ | framer-motion: page transitions ✅, sidebar/drawer ✅, chart reveals ✅ (`<ChartReveal>` on dashboard + profit/loss charts); modal/sheet use CSS anim |
| ✅ | Global error handling → toast, mapped to server `ApiError`/Zod shape (`lib/apiError.ts` + sonner) |
| ✅ | Data-table conventions: pagination ✅, skeletons ✅, empty states ✅, filter ✅; server-side **sort** ✅ (allow-listed columns via `useTableSort` + `<SortableHead>`) on products, sales, suppliers, customers, purchases. (TanStack wrapper still optional) |
| ✅ | Forms: RHF + zod mirroring server validation — products, batches, branches, users, suppliers, customers, purchases, branding (small dialogs use plain state) |
| ✅ | Dark mode (theme toggle) + responsive (mobile sidebar drawer) |
| 🟡 | Build as static SPA, env-driven `VITE_API_URL` ✅; **nginx/aaPanel deploy config TBD** |
| 🟡 | Tests: unit (apiError, PLAN_FEATURES, authSlice, useTableSort) ✅ + RTL (RequireRole, FeatureGate, SettleDueDialog, Breadcrumbs) ✅ — 35 tests. Smoke E2E **scaffolded** (Playwright + `e2e/` seeding global-setup + journey spec, `npm run test:e2e`) but **not yet verified green** — finish later. It already surfaced + fixed a real product-form bug (empty optional number → validation failure) |

---

## Server-side changes made to support the dashboard

These live in `medipos-server` (not this app) but were required to make dashboard
features work end-to-end:

- ✅ **`GET /api/v1/tenants/me`** — authenticated, self-scoped tenant (plan,
  subscription, limits, resolved `features`) so plan-gating is live on boot.
- ✅ **Global Mongoose `toJSON` transform** (`_id → id`, drop `__v`, strip
  `passwordHash`) so list responses (products, etc.) expose a clean `id`.
- ✅ **CORS** — added `http://localhost:5174` (dashboard dev origin) to `CORS_ORIGINS`.
- ✅ **Server-side list sort** — `buildSort` helper + `sortDirSchema` in `utils/validators`.
  Allow-listed `sortBy`/`sortDir` on the `products` (`name`/`category`/`reorderLevel`/
  `createdAt`), `sales` (`createdAt`/`totalAmount`/`dueAmount`), `suppliers`
  (`name`/`dueBalance`/`createdAt`), `customers` (`name`/`dueBalance`/`createdAt`)
  and `purchases` (`createdAt`/`totalAmount`) list endpoints, each defaulting to
  its previous order. `suppliers` gained a `listSuppliersQuerySchema` (it took no
  query before). Product cache key includes the sort.

---

## Next up
All feature phases (0 → 3) are built; every route is a real page. The branch
switcher, breadcrumbs, chart reveals, RTL/unit tests, and server-side sort
(products + sales) are all **done**. What genuinely remains:

- **Finish the smoke E2E** — re-run `npm run test:e2e` after the product-form fix
  and confirm green, then mark it ✅ (harness + spec already written under `e2e/`).
- **TanStack data-table wrapper** (optional DX cleanup; current shadcn table works).
- (Batches list sort is the only remaining list without sortable headers — its
  default FEFO/expiry order is usually what you want, so left as-is.)
- **Deploy config** (nginx/aaPanel) — deferred while running locally.

**Server follow-up still open:** the SSLCommerz `payment-return` redirect route
(see Phase 1.5 note) so the `?payment=` banner loop closes end-to-end.

### Bug fixes this session
- **ProductFormDialog**: optional numeric fields (`unitsPerBox`, `reorderLevel`)
  now map empty → `undefined` before `z.coerce.number()`, so leaving them blank no
  longer fails validation (`''` was coercing to `0`, defeating `.optional()` /
  `.positive()`). Surfaced by the smoke E2E.
- **Server `Product` barcode index** (`product.model.ts`): the unique barcode index
  was a compound **`sparse`** index, which doesn't skip barcode-less products
  (because `tenantId` is always present) — so the *second* product saved without a
  barcode 409'd on `{ tenant, null }`. Switched to a **partial** index
  (`partialFilterExpression: { barcode: { $type: 'string' } }`), same pattern as
  `Sale.clientUuid`. Required a one-time DB migration: drop the stale
  `tenantId_1_barcode_1` index so the corrected one rebuilds (done).
