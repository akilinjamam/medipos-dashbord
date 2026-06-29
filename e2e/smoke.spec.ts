import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SEED_FILE, type Seed } from './global-setup';

// Seed (tenant + owner + branch + supplier) is created by global-setup.
const seed: Seed = JSON.parse(readFileSync(SEED_FILE, 'utf-8'));

// 60 days out → lands inside the 90-day expiry report window.
const expiry = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
const productName = `E2E Paracetamol ${Date.now()}`;

// Assertions target durable UI state (table cells, badges, dialogs closing)
// rather than transient toasts, which auto-dismiss and make tests flaky.
test('owner: login → add product → record + receive purchase → see it in the expiry report', async ({
  page,
}) => {
  // --- 1. Log in (auth happy path) ---
  await page.goto('/login');
  await page.getByLabel('Tenant ID').fill(seed.tenantId);
  await page.getByLabel('Phone').fill(seed.phone);
  await page.getByLabel('Password').fill(seed.password);
  await page.getByRole('button', { name: /sign in/i }).click();

  // Heading (not the toast, which also says "Welcome back").
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();

  // --- 2. Create a product (write + read on the catalog) ---
  await page.getByRole('link', { name: 'Products' }).click();
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
  await page.getByRole('button', { name: /new product/i }).click();
  await page.getByPlaceholder('Napa 500mg').fill(productName);
  await page.getByRole('button', { name: /create product/i }).click();
  // Dialog closes and the new row appears → creation succeeded.
  await expect(page.getByRole('cell', { name: productName })).toBeVisible();

  // --- 3. Record a purchase order for that product ---
  await page.getByRole('link', { name: 'Purchase Orders' }).click();
  await page.getByRole('button', { name: /new order/i }).click();

  const orderDialog = page.getByRole('dialog');
  // Branch + supplier default to the single seeded options; pick the product.
  await orderDialog.getByRole('combobox').nth(2).selectOption({ label: productName });
  await orderDialog.getByPlaceholder('Batch #').fill('E2E-B1');
  await orderDialog.locator('input[type="date"]').fill(expiry);
  await orderDialog.getByPlaceholder('Qty').fill('10');
  await orderDialog.getByPlaceholder('Cost').fill('5');
  await orderDialog.getByPlaceholder('Sell').fill('8');
  await orderDialog.getByRole('button', { name: /create order/i }).click();

  // The PO row appears (pending) → open it.
  await expect(page.getByRole('cell', { name: 'E2E Supplier' }).first()).toBeVisible();
  await page.getByRole('cell', { name: 'E2E Supplier' }).first().click();

  // --- 4. Receive it (server transaction: creates the batch, raises due) ---
  await page.getByRole('dialog').getByRole('button', { name: 'Receive', exact: true }).click();
  await page.getByRole('button', { name: /receive goods/i }).click();
  // Confirm dialog + drawer close once the receipt transaction completes.
  await expect(page.getByRole('button', { name: /receive goods/i })).toBeHidden();
  await expect(page.getByText('Received').first()).toBeVisible();

  // --- 5. See the resulting stock in a report (read path) ---
  await page.getByRole('link', { name: 'Reports' }).click();
  await page.getByRole('button', { name: 'Expiry', exact: true }).click();
  await expect(page.getByRole('cell', { name: productName })).toBeVisible();
});
