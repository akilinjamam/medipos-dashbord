import { request } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const API = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1';

export interface Seed {
  tenantId: string;
  phone: string;
  password: string;
  branchId: string;
  supplierId: string;
}

// Resolved from the project root (Playwright's cwd) so it works under ESM,
// where `__dirname` is not available.
export const SEED_FILE = path.join(process.cwd(), 'e2e', '.seed', 'seed.json');

/**
 * Seed a fresh, isolated tenant for the smoke run via the public/owner API:
 *   create-tenant → register owner → create a branch + supplier.
 * The owner credentials are written to `e2e/.seed/seed.json` for the spec to
 * log in through the UI. Each run uses a unique phone/tenant so re-runs don't
 * collide. The dashboard/API must be running (see e2e/README.md).
 */
export default async function globalSetup(): Promise<void> {
  const ctx = await request.newContext();
  const stamp = Date.now();
  const phone = `0179${String(stamp).slice(-7)}`;
  const password = 'passw0rd';

  const ok = async (label: string, res: Awaited<ReturnType<typeof ctx.post>>) => {
    if (!res.ok()) throw new Error(`[seed] ${label} failed: ${res.status()} ${await res.text()}`);
    return (await res.json()).data;
  };

  // Platinum so every plan-gated section is reachable in the run.
  const tenant = await ok(
    'create-tenant',
    await ctx.post(`${API}/tenants/create-tenant`, {
      data: { name: `E2E Pharmacy ${stamp}`, plan: 'platinum' },
    }),
  );

  const reg = await ok(
    'register owner',
    await ctx.post(`${API}/auth/register`, {
      data: { tenantId: tenant.id, name: 'E2E Owner', phone, password, role: 'owner' },
    }),
  );
  const headers = { Authorization: `Bearer ${reg.accessToken}` };

  const branch = await ok(
    'create branch',
    await ctx.post(`${API}/branches`, {
      headers,
      data: { name: 'Main Branch', isMainBranch: true },
    }),
  );

  const supplier = await ok(
    'create supplier',
    await ctx.post(`${API}/suppliers`, { headers, data: { name: 'E2E Supplier' } }),
  );

  await ctx.dispose();

  const seed: Seed = {
    tenantId: tenant.id,
    phone,
    password,
    branchId: branch.id,
    supplierId: supplier.id,
  };
  mkdirSync(path.dirname(SEED_FILE), { recursive: true });
  writeFileSync(SEED_FILE, JSON.stringify(seed, null, 2));
}
