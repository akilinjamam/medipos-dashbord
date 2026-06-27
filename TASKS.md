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
- [~] Hydrate session on boot (`GET /api/v1/auth/me` → user, role, tenant, plan, branch) — `/me` gives user/role/branch; plan/tenant read via `/tenants/me` (server endpoint may need adding)
- [x] **Logout** (`POST /api/v1/auth/logout`)
- [x] **App shell**: collapsible sidebar nav, topbar (tenant name, plan badge, user menu), toasts (breadcrumb TBD)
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

- [ ] **Branches CRUD** (`/api/v1/branches`) — gated by plan `branches` limit; enforce single main branch (server enforces limit; surface errors)
- [ ] **Users/staff CRUD** (`/api/v1/users`) — invite/create, assign role + branch, soft-delete (`isActive`), respect `userLimit`
- [ ] **Suppliers CRUD** (`/api/v1/suppliers`) + **due settlement** (record payments against supplier due)
- [ ] **Purchase orders** (`/api/v1/purchases`) — create PO (items: product, batchNo, qty, costPrice, expiry), list, status
- [ ] **Goods receipt** — receive a PO (server runs a transaction: creates batches, raises supplier due); reflect new stock + payable
- [ ] **Branch switcher / scoping** in lists where relevant
- [ ] **Customers & due ledger** (`/api/v1/customers`) — CRUD, due balance ledger, payments
- [ ] **SMS / notifications** (Gold+ `smsAlerts`) — view scheduled alert config; manual trigger (`/api/v1/notifications`); plan-gate the section

## Phase 3 — Platinum

- [ ] **Cross-branch stock transfer** (`/api/v1/transfers`) — initiate transfer (source→dest), list/history (transactional, FEFO-preserving on server)
- [ ] **BI dashboard (advanced)** — richer charts on `/api/v1/reports/dashboard` data; trend lines, comparisons
- [ ] **Prescription history** (`/api/v1/customers` prescription read/export — Platinum-gated) — per-customer history view + export
- [ ] **API access / tokens** (`/api/v1/api-tokens`, owner-only, `apiAccess`) — issue / list / revoke `mpk_` tokens, show once on creation
- [ ] **White-labeling** (`GET/PATCH /api/v1/tenants/branding`, Platinum) — upload logo, set colours/business name/footer; live preview of invoice branding

## Cross-cutting / polish

- [ ] **Plan-feature gating helper** — single hook/`<FeatureGate feature="...">` reading tenant plan from `/me` (mirror server's single `PLAN_FEATURES` map philosophy — don't scatter `if (plan===...)`)
- [ ] **Role gating helper** — `<RequireRole roles={['owner']}>` for profit/loss, user mgmt, tokens, etc.
- [ ] **framer-motion**: page transitions, sidebar, modal/drawer, chart reveals
- [ ] Global error handling → toast, mapped to server `ApiError`/Zod error shape
- [ ] Data-table conventions: server-side pagination/sort/filter (match server pagination validators), skeletons, empty states
- [ ] Forms: react-hook-form + zod schemas mirroring server `*.validation.ts`
- [ ] Dark mode (shadcn theming), responsive (manager may use a tablet)
- [ ] Build as static SPA behind nginx (VPS/aaPanel); env-driven `VITE_API_URL`
- [ ] Tests: Vitest + RTL for guards/forms/reducers; smoke E2E for login → create product → record purchase → see report

---

### Endpoints this app consumes (quick reference, all under `/api/v1`)
`auth/*` · `tenants` (+ `/branding`) · `branches` · `users` · `products` · `batches` (+ `/near-expiry`, `/low-stock`, `/fefo`) · `suppliers` · `purchases` · `sales` (+ `/returns`) · `customers` · `reports` (`/sales`, `/sales/pdf`, `/profit-loss`, `/dashboard`, `/movers`, `/expiry`, `/rebuild-summary`) · `subscriptions` · `notifications` · `transfers` · `api-tokens`
