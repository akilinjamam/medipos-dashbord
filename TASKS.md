# MediPOS — Admin / Owner Dashboard (`medipos-dashboard`) — Task List

> **App role:** the management console for owners/managers — inventory, purchasing, staff, reports/BI, subscription & billing, settings. **No offline requirement** (online-only), so it's a straight Vite SPA behind a login.
>
> **Stack:** React + **Vite** · TypeScript · Redux Toolkit + **RTK Query** (state + API) · Tailwind CSS · shadcn/ui · framer-motion · react-hook-form + zod · React Router · a charts lib (Recharts) for BI.
>
> **Backend:** all endpoints under **`/api/v1`**. Auth = JWT access (in memory) + **httpOnly refresh cookie** (path `/api/v1/auth`, refresh with `credentials: 'include'`). Roles: `owner | manager | cashier` — **cashiers should not access this app**; gate at login. Plan features (`branches/offlineMode/smsAlerts/apiAccess/whiteLabeling/prescriptionHistory`) come from `/me`/tenant and gate whole sections.
>
> Legend: `[ ]` todo · `[~]` in progress · `[x]` done

---

## Phase 0 — Project scaffold & foundations

- [x] `npm create vite@latest` → React + TypeScript (SWC) in this folder
- [x] Tailwind CSS (+ `tailwindcss-animate`) configured
- [x] Init **shadcn/ui** (`components.json`, `@/components/ui`, `cn()`, `@/*` path alias in `tsconfig` + `vite.config`)
- [x] Add **framer-motion**, **react-hook-form**, **zod**, **@hookform/resolvers**
- [x] **Redux Toolkit** + **react-redux** store, typed hooks
- [x] **RTK Query** base API (`${VITE_API_URL}/api/v1`, `credentials: 'include'`, Bearer from auth slice, tag-based cache invalidation per resource)
- [x] **React Router** with an authenticated dashboard layout (sidebar + topbar) and route-level role guards
- [x] Add **Recharts** (or similar) for reports/BI
- [~] Add a **data-table** primitive (TanStack Table + shadcn table) for the many CRUD lists — shadcn `table` + server-side `DataTablePagination` in place; TanStack Table installed, full wrapper TBD
- [x] ESLint + Prettier (mirror server), `.env.example` (`VITE_API_URL`)
- [x] Shared TS API types mirroring server models

## Phase 1 — Auth, shell & dashboard home (Silver MVP)

- [x] **Login** (`POST /api/v1/auth/login`) — reject `cashier` role (POS-only) with a clear message
- [x] Access token in memory; **silent refresh** on 401 (`POST /api/v1/auth/refresh`, `credentials:'include'`)
- [x] Hydrate session on boot (`GET /api/v1/auth/me` → user, role, branch) + plan/tenant via `GET /api/v1/tenants/me` (server endpoint added)
- [x] **Logout** (`POST /api/v1/auth/logout`)
- [x] **App shell**: collapsible sidebar nav, topbar (tenant name, plan badge, branch switcher, user menu), toasts, **breadcrumbs** (route-derived from nav labels)
- [x] **Role-based nav** — owner sees everything incl. profit/loss; manager sees operations; sections hidden by plan feature
- [x] **Home dashboard** (`GET /api/v1/reports/dashboard`) — KPI cards (today's sales/profit), low-stock & expiry counts, receivable/payable, top movers; charts via Recharts

## Phase 1 — Product & batch management (Silver MVP)

- [x] **Products CRUD** (`GET/POST /api/v1/products`, `GET/PATCH/DELETE /api/v1/products/:id`) — list w/ search, create/edit form (react-hook-form + zod: name, generic, brand, manufacturer, dosageForm, strength, category OTC/Rx/Controlled, unit, unitsPerBox, barcode, reorderLevel)
- [x] **Batches / stock-in** (`GET/POST /api/v1/batches`, `PATCH/DELETE /api/v1/batches/:id`) — batchNo, expiry, cost/sell price, qty; delete is owner/manager only (with confirm). Supplier link deferred to the Phase 2 purchase-receipt flow
- [x] **Near-expiry view** (`GET /api/v1/batches/near-expiry`) — 30/60/90-day filters, badges
- [x] **Low-stock view** (`GET /api/v1/batches/low-stock`) — on-hand vs `reorderLevel`
- [x] **FEFO inspector** (`GET /api/v1/batches/fefo`) — read-only allocation preview per product

## Phase 1 — Sales & basic reports (Silver MVP)

- [x] **Sales history** (`GET /api/v1/sales`, `/:id`) — date/branch/payment filters, side-drawer detail, invoice PDF link (`/:id/invoice`). Payment filter is client-side (no server param); list is cursor-paginated (flat array, no total)
- [x] **Returns log** (`GET /api/v1/sales/returns`, `/returns/:returnId`) — date/branch filters + detail drawer
- [x] **Sales report** (`GET /api/v1/reports/sales`, owner/manager) + **PDF export** (`/reports/sales/pdf`)
- [x] **Profit/Loss report** (`GET /api/v1/reports/profit-loss`, **owner-only**) — KPIs + bar chart
- [x] **Fast/slow movers** (`GET /api/v1/reports/movers`) and **expiry report** (`GET /api/v1/reports/expiry`)
- [x] **Manual summary rebuild** (`POST /api/v1/reports/rebuild-summary`, owner) — date-picker dialog

## Phase 1.5 — Subscription & billing (wire in EARLY — gates the business model)

- [x] **Current plan view** (`GET /api/v1/subscriptions/me`) — plan, status, expiry, branch/user limits
- [x] **Plan upgrade/downgrade** (`POST /api/v1/subscriptions/change-plan`) — Silver/Gold/Platinum comparison UI, owner-only actions
- [x] **Payment init** (`POST /api/v1/subscriptions/initiate`) — start checkout, redirect to gateway. NOTE: success/fail handled via a `?payment=` query param on `/subscription`; the gateway return URLs point at the API server — a server-side redirect to the dashboard with that param is still required to fully close the loop
- [x] **Subscription status / expiry banners** — global `<SubscriptionBanner>`: past-due, canceled/auto-downgrade, ≤7-day renewal reminder
- [x] (Webhook/IPN is server-side only — no UI; status reflected via `/me`)

## Phase 2 — Multi-branch, staff, suppliers, purchasing (Gold)

- [x] **Branches CRUD** (`/api/v1/branches`) — plan-limit usage indicator, create/edit, main-branch flag; server enforces the limit and errors surface
- [x] **Users/staff CRUD** (`/api/v1/users`) — create w/ password, assign role + branch, password reset on edit, soft-delete (`DELETE`, owner-only), reactivate via edit, `userLimit` seat counter
- [x] **Suppliers CRUD** (`/api/v1/suppliers`) + **due settlement** (`/:id/settle-due`, shared `<SettleDueDialog>`)
- [x] **Purchase orders** (`/api/v1/purchases`) — multi-line PO form (product, batchNo, qty, cost/sell, expiry), list w/ branch/supplier/status filters
- [x] **Goods receipt** — receive/cancel from the PO detail drawer (`/:id/receive`, `/:id/cancel`); receive invalidates Batch + Supplier caches so stock + payable refresh
- [x] **Branch switcher / scoping** — global topbar `<BranchSwitcher>` backed by `uiSlice` + `useSelectedBranch` (persisted to localStorage); batches, sales, returns, reports, purchases and transfers all scope to it. Hidden for single-branch tenants; auto-resets if the selected branch disappears
- [x] **Customers & due ledger** (`/api/v1/customers`) — CRUD, search + has-due filter, settle due, total-receivable summary
- [x] **SMS / notifications** (Gold+ `smsAlerts`) — manual expiry-alert + due-reminder triggers (`/api/v1/notifications/*`); section plan-gated via `<FeatureGate feature="smsAlerts">`

## Phase 3 — Platinum

- [x] **Cross-branch stock transfer** (`/api/v1/transfers`) — source-batch → dest-branch transfer form (qty-capped, excludes origin branch), history list with branch filter
- [x] **BI dashboard (advanced)** — corrected the home dashboard to the real `/reports/dashboard` shape; sales+profit area trend (from `/reports/sales` per-day), horizontal top-movers bar chart, receivable/payable
- [x] **Prescription history** (`/api/v1/customers/:id/prescriptions` read + add — Platinum-gated via `useFeature`) — per-customer drawer with add form + client-side CSV export
- [x] **API access / tokens** (`/api/v1/api-tokens`, owner-only, `apiAccess`) — issue / list / revoke; plaintext token shown once with copy-to-clipboard
- [x] **White-labeling** (`GET/PUT /api/v1/tenants/branding`, Platinum) — businessName/logoUrl/primaryColor/address/phone/footer form with a live invoice preview (logo upload deferred — server takes a `logoUrl`, so it's a URL field for now)

## Cross-cutting / polish

- [x] **Plan-feature gating helper** — `<FeatureGate feature="...">` / `useFeature` + client `PLAN_FEATURES` mirror (used across notifications, transfers, api-tokens, branding, prescriptions)
- [x] **Role gating helper** — `<RequireRole>` / `useHasRole` (profit/loss, staff, branches, tokens, settle-due, etc.)
- [x] **framer-motion**: page transitions ✅, sidebar/drawer ✅, chart reveals ✅ (`<ChartReveal>` fade+slide on the dashboard area/bar charts and the profit/loss chart, pairing with Recharts' own draw animation; respects reduced-motion); modal + sheet use CSS animations
- [x] Global error handling → toast, mapped to server `ApiError`/Zod shape (`lib/apiError.ts` + sonner)
- [x] Data-table conventions: server-side pagination ✅ (sales/products), filters ✅, skeletons ✅, empty states ✅; server-side **sort** ✅ on products, sales, suppliers, customers, purchases (allow-listed `sortBy`/`sortDir` on the server; `useTableSort` + `<SortableHead>` tri-state headers on the client). Batches keeps its fixed FEFO/expiry order; TanStack wrapper still optional
- [x] Forms: react-hook-form + zod mirroring server `*.validation.ts` (products, batches, branches, users, suppliers, customers, purchases, branding; lightweight dialogs use plain state)
- [x] Dark mode (theme toggle) + responsive (mobile sidebar drawer)
- [ ] Build as static SPA behind nginx (VPS/aaPanel); env-driven `VITE_API_URL` — **deferred (running locally for now)**
- [~] Tests: Vitest + RTL for guards/forms/reducers ✅ (authSlice, useTableSort, RequireRole, FeatureGate, SettleDueDialog, Breadcrumbs — 35 tests via `src/test/utils.tsx` store helper). **Smoke E2E scaffolded** with Playwright (`e2e/global-setup.ts` seeds a tenant via the API; `e2e/smoke.spec.ts` runs login → create product → record + receive purchase → expiry report; `npm run test:e2e`) — **written but not yet verified green; finish later**. It already caught + fixed a real product-form validation bug

---

### Endpoints this app consumes (quick reference, all under `/api/v1`)
`auth/*` · `tenants` (+ `/branding`) · `branches` · `users` · `products` · `batches` (+ `/near-expiry`, `/low-stock`, `/fefo`) · `suppliers` · `purchases` · `sales` (+ `/returns`) · `customers` · `reports` (`/sales`, `/sales/pdf`, `/profit-loss`, `/dashboard`, `/movers`, `/expiry`, `/rebuild-summary`) · `subscriptions` · `notifications` · `transfers` · `api-tokens`
