# MediPOS Dashboard — Progress

Snapshot of `TASKS.md` status as of **2026-06-24**.
Legend: ✅ done · 🟡 partial · ⬜ not started

> Verification: `npm run build` (tsc + vite) ✅, `npm run lint` ✅, `npm test` (8 tests) ✅.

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
| 🟡 | App shell: collapsible sidebar, mobile drawer, topbar (tenant name, plan badge, user menu), toasts — **breadcrumb still TBD** |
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
| ⬜ | Branches CRUD (plan `branches`-gated) |
| ⬜ | Users/staff CRUD (role+branch, soft-delete, `userLimit`) |
| ⬜ | Suppliers CRUD + due settlement |
| ⬜ | Purchase orders |
| ⬜ | Goods receipt (transactional) |
| ⬜ | Branch switcher / scoping |
| ⬜ | Customers & due ledger |
| ⬜ | SMS / notifications (Gold+ `smsAlerts`-gated) |

> Note: `/branches`, `/users`, `/suppliers`, `/purchases`, `/customers`, `/notifications`
> routes + nav entries (role/feature-gated) exist as placeholders.

## Phase 3 — Platinum

| Status | Task |
|---|---|
| ⬜ | Cross-branch stock transfer (`/transfers`) |
| ⬜ | BI dashboard (advanced charts) |
| ⬜ | Prescription history (Platinum-gated) |
| ⬜ | API access / tokens (`/api-tokens`, owner-only, `apiAccess`-gated) |
| ⬜ | White-labeling (`/tenants/branding`, Platinum) |

> Note: `/transfers` and `/api-tokens` routes + nav exist as placeholders.

## Cross-cutting / polish

| Status | Task |
|---|---|
| ✅ | Plan-feature gating helper (`<FeatureGate>` / `useFeature` + `PLAN_FEATURES` mirror) |
| ✅ | Role gating helper (`<RequireRole>` / `useHasRole`) |
| 🟡 | framer-motion: page transitions ✅, sidebar/drawer ✅; modal/drawer uses CSS anim, chart reveals not done |
| ✅ | Global error handling → toast, mapped to server `ApiError`/Zod shape (`lib/apiError.ts` + sonner) |
| 🟡 | Data-table conventions: pagination ✅, skeletons ✅, empty states ✅, filter ✅; **server-side sort TBD** |
| 🟡 | Forms: RHF + zod mirroring server validation — login + products done; others as built |
| ✅ | Dark mode (theme toggle) + responsive (mobile sidebar drawer) |
| 🟡 | Build as static SPA, env-driven `VITE_API_URL` ✅; **nginx/aaPanel deploy config TBD** |
| 🟡 | Tests: unit (apiError, PLAN_FEATURES) ✅; **RTL guards/forms + smoke E2E TBD** |

---

## Server-side changes made to support the dashboard

These live in `medipos-server` (not this app) but were required to make dashboard
features work end-to-end:

- ✅ **`GET /api/v1/tenants/me`** — authenticated, self-scoped tenant (plan,
  subscription, limits, resolved `features`) so plan-gating is live on boot.
- ✅ **Global Mongoose `toJSON` transform** (`_id → id`, drop `__v`, strip
  `passwordHash`) so list responses (products, etc.) expose a clean `id`.
- ✅ **CORS** — added `http://localhost:5174` (dashboard dev origin) to `CORS_ORIGINS`.

---

## Next up
**Phase 2 — Multi-branch, staff, suppliers, purchasing (Gold)** — Branches CRUD
(plan `branches`-gated), Users/staff CRUD (role+branch, soft-delete, `userLimit`),
Suppliers CRUD + due settlement, Purchase orders + goods receipt, Customers &
due ledger, and SMS/notifications (Gold+ `smsAlerts`-gated).
