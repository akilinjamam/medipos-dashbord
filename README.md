# MediPOS — Admin / Owner Dashboard (`medipos-dashboard`)

The management console for pharmacy **owners/managers** — inventory, purchasing,
staff, reports/BI, subscription & billing, settings. Online-only (no offline
requirement), so it's a straight **Vite SPA** behind a login.

> Cashiers do **not** use this app — they use the POS terminal (`medipos-client`).
> Login rejects the `cashier` role.

## Stack

React + Vite · TypeScript · Redux Toolkit + RTK Query · Tailwind + shadcn-style
UI · framer-motion · react-hook-form + zod · React Router · Recharts.

## Getting started

```bash
cp .env.example .env       # set VITE_API_URL to the medipos-server origin
npm install
npm run dev                # http://localhost:5174
```

The client talks to `${VITE_API_URL}/api/v1`. Auth = JWT access token (in
memory) + httpOnly refresh cookie; a 401 triggers a single silent
`POST /auth/refresh` + retry (see `src/services/api.ts` + `mutex.ts`).

### Login

The server scopes login by tenant (phone is unique *per tenant*), so the login
form needs **Tenant ID + Phone + Password**. New-pharmacy onboarding (creating a
tenant + owner) is a separate flow and is not part of this app — `/auth/register`
only adds a user to an *existing* tenant and defaults to `cashier`.

## Scripts

```bash
npm run dev         # Vite dev server
npm run build       # tsc -b && vite build  -> dist/
npm run preview     # preview the production build
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run format      # prettier --write
npm test            # vitest run
```

## Architecture

```
src/
  app/            store + typed hooks
  services/       RTK Query base (silent refresh) + per-resource endpoint slices
  features/auth/  auth slice, bootstrap, role/feature hooks, PLAN_FEATURES mirror
  components/
    ui/           shadcn-style primitives (button, input, card, table, dialog…)
    auth/         RequireAuth / RequireRole / FeatureGate route guards
    layout/       DashboardLayout (sidebar + topbar), nav config
    dashboard/    KPI cards etc.
    common/       shared bits (pagination)
  pages/          route screens (login, home, products, placeholders, errors)
  lib/            cn(), formatters, env, API error mapping
  types/          shared API types mirroring server models
```

### Conventions (mirroring the server)

- **One `PLAN_FEATURES` map** (`features/auth/planFeatures.ts`) — no scattered
  `if (plan === ...)`. Gate sections with `<FeatureGate feature="…">` /
  `useFeature()`. UI-only; the server still enforces every limit.
- **Role gating** via `<RequireRole roles={[…]}>` / `useHasRole()` — profit/loss
  and owner-only sections gate here AND on the server.
- Forms use **react-hook-form + zod** schemas that mirror the server's
  `*.validation.ts`; server `ApiError`/Zod errors are mapped in `lib/apiError.ts`.
- Lists use **server-side pagination** matching `{ data, total, page, limit }`.

## Status

Implemented: Phase 0 scaffold, Phase 1 auth (login + silent refresh + `/me`
hydration + logout), app shell, home dashboard, and Products CRUD. Remaining
TASKS.md phases are wired into routing/nav as placeholders.
