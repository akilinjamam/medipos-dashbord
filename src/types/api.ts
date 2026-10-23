/**
 * Shared API types mirroring `medipos-server` models and response envelopes.
 *
 * Server conventions (see medipos-server CLAUDE.md):
 *  - Single resource:   { data: T }
 *  - Paginated list:    { data: T[]; total; page; limit }   (flat, not nested)
 *  - Errors:            { message, ...; errors?: ZodIssue[] } via ApiError/errorHandler
 */

export type Role = 'owner' | 'manager' | 'cashier';
export type Plan = 'silver' | 'gold' | 'platinum';
export type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'trialing';
export type ProductCategory = 'OTC' | 'Rx' | 'Controlled';
export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'card' | 'due';
export type ReturnStatus = 'none' | 'partial' | 'full';

/** Standard single-resource envelope. */
export interface DataResponse<T> {
  data: T;
}

/** Standard paginated-list envelope (flat). */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

/** Shape returned by /auth/login, /auth/register and embedded in /auth/me. */
export interface PublicUser {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  branchId?: string;
}

export interface LoginRequest {
  /** The pharmacy's login code (e.g. "MP-4K7TQ2") or a legacy raw ObjectId. */
  tenantId?: string;
  phone: string;
  password: string;
}

export interface LoginResponse {
  user: PublicUser;
  accessToken: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface Tenant {
  id: string;
  name: string;
  /** Human-friendly login code staff type at sign-in instead of the raw id. */
  code?: string;
  plan: Plan;
  subscriptionStatus?: string;
  subscriptionExpiresAt?: string;
  branchLimit: number;
  userLimit: number;
}

/** POST /auth/signup — creates tenant + Main Branch + owner atomically. */
export interface SignupRequest {
  pharmacyName: string;
  plan?: Plan;
  name: string;
  phone: string;
  email?: string;
  password: string;
}

export interface SignupResponse {
  user: PublicUser;
  accessToken: string;
  /** Server sends the CurrentTenant shape — a superset of Tenant. */
  tenant: Tenant;
}

/** Per-plan feature flags (mirrors server PLAN_FEATURES; UI gating only). */
export interface PlanFeatures {
  branches: number;
  offlineMode: boolean;
  smsAlerts: boolean;
  apiAccess: boolean;
  whiteLabeling: boolean;
  prescriptionHistory: boolean;
}

/** GET /api/v1/subscriptions/me — current plan, status and resolved limits. */
export interface SubscriptionView {
  plan: Plan;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt?: string;
  branchLimit: number;
  userLimit: number;
  features: PlanFeatures;
}

/** POST /api/v1/subscriptions/initiate — hosted-checkout handoff. */
export interface PaymentSession {
  gatewayUrl: string;
  tranId: string;
  amount: number;
}

/** GET /api/v1/subscriptions/payment-info — manual-billing details. */
export interface PaymentInfo {
  /** True when no gateway is configured — upgrades go through TrxID requests. */
  manual: boolean;
  bkashNumber?: string;
  nagadNumber?: string;
  supportContact?: string;
  prices: Record<Plan, number>;
}

export type UpgradeRequestStatus = 'pending' | 'approved' | 'rejected';

/** Manual upgrade request — money sent to the owner's number, TrxID submitted. */
export interface UpgradeRequest {
  id: string;
  plan: Plan;
  amount: number;
  method: 'bkash' | 'nagad';
  trxId: string;
  status: UpgradeRequestStatus;
  /** Rejection reason from the platform owner. */
  note?: string;
  createdAt: string;
}

export interface RequestUpgradeBody {
  plan: Plan;
  method: 'bkash' | 'nagad';
  trxId: string;
}

export interface Branch {
  id: string;
  tenantId: string;
  name: string;
  address?: string;
  phone?: string;
  isMainBranch: boolean;
  isActive?: boolean;
}

/** Staff member (GET /api/v1/users). Password hash never leaves the server. */
export interface Staff {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  branchId?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  id: string;
  tenantId: string;
  name: string;
  phone?: string;
  address?: string;
  /** Outstanding payable to this supplier. */
  dueBalance: number;
  isActive: boolean;
}

export interface Prescription {
  date?: string;
  doctorName?: string;
  notes?: string;
  fileKey?: string;
}

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  phone?: string;
  /** Outstanding receivable from this customer. */
  dueBalance: number;
  prescriptionHistory?: Prescription[];
  isActive: boolean;
}

export type PurchaseStatus = 'pending' | 'received' | 'cancelled';
export type PurchasePaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface PurchaseItem {
  productId: string;
  batchNo: string;
  qty: number;
  costPrice: number;
  sellPrice: number;
  expiryDate: string;
}

export interface Purchase {
  id: string;
  tenantId: string;
  branchId: string;
  supplierId: string;
  items: PurchaseItem[];
  totalAmount: number;
  amountPaid: number;
  status: PurchaseStatus;
  paymentStatus: PurchasePaymentStatus;
  receivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseReturnItem {
  productId: string;
  batchNo: string;
  qty: number;
  costPrice: number;
}

/** Debit note against a received PO — removes stock and credits the supplier due. */
export interface PurchaseReturn {
  id: string;
  tenantId: string;
  purchaseId: string;
  branchId: string;
  supplierId: string;
  items: PurchaseReturnItem[];
  totalAmount: number;
  reason: string;
  createdAt: string;
  updatedAt: string;
}

/** One supplier payment installment against a received PO (audit trail behind amountPaid). */
export interface PurchasePayment {
  id: string;
  tenantId: string;
  purchaseId: string;
  supplierId: string;
  branchId: string;
  amount: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  tenantId: string;
  batchId: string;
  name: string;
  genericName?: string;
  brand?: string;
  manufacturer?: string;
  dosageForm?: string;
  strength?: string;
  category: ProductCategory;
  unit?: string;
  unitsPerBox?: number;
  barcode?: string;
  reorderLevel?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Batch {
  id: string;
  tenantId: string;
  productId: string;
  branchId: string;
  batchNo: string;
  expiryDate: string;
  costPrice: number;
  sellPrice: number;
  quantityInStock: number;
  supplierId?: string;
  purchaseDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** One batch slice in a FEFO allocation plan (GET /batches/fefo). */
export interface FefoAllocationLine {
  batchId: string;
  batchNo: string;
  expiryDate: string;
  sellPrice: number;
  quantity: number;
}

/** Read-only FEFO allocation preview for a requested quantity. */
export interface FefoAllocation {
  productId: string;
  branchId: string;
  requested: number;
  allocated: number;
  fulfillable: boolean;
  lines: FefoAllocationLine[];
}

/** One product/branch below its reorder level (GET /batches/low-stock). */
export interface LowStockRow {
  productId: string;
  branchId: string;
  name: string;
  totalStock: number;
  reorderLevel: number;
  /** reorderLevel - totalStock, always ≥ 0. */
  shortfall: number;
}

export interface SaleItem {
  productId: string;
  batchId: string;
  batchNo: string;
  qty: number;
  unitPrice: number;
  discount: number;
  /** Cost snapshot at sale time (powers profit reports). */
  costPrice: number;
  /** Units of this line already returned (≤ qty). */
  returnedQty: number;
}

export interface Sale {
  id: string;
  tenantId: string;
  /** Customer-facing sequential number (`INV-000042`); absent on pre-feature sales. */
  invoiceNo?: string;
  branchId: string;
  cashierId: string;
  customerId?: string;
  items: SaleItem[];
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  returnStatus: ReturnStatus;
  refundedAmount: number;
  syncedFromOffline: boolean;
  clientUuid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaleReturnItem {
  productId: string;
  batchId: string;
  batchNo: string;
  qty: number;
  unitPrice: number;
  discount: number;
  costPrice: number;
}

export interface SaleReturn {
  id: string;
  tenantId: string;
  saleId: string;
  branchId: string;
  customerId?: string;
  processedBy: string;
  items: SaleReturnItem[];
  refundAmount: number;
  dueReversed: number;
  cashRefunded: number;
  reason?: string;
  createdAt: string;
  updatedAt: string;
}

/** Result of generating/storing a PDF (invoice or report). */
export interface StoredObject {
  key: string;
  url: string;
  storage: 's3' | 'local';
}

/** One day's pre-aggregated branch summary (rows inside SalesReport). */
export interface DailySummary {
  id: string;
  branchId: string;
  date: string;
  transactionCount: number;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  totalDue: number;
}

/** GET /api/v1/reports/sales — totals over a date range + per-day rows. */
export interface SalesReport {
  from: string;
  to: string;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  totalDue: number;
  transactionCount: number;
  days: DailySummary[];
}

/** GET /api/v1/reports/profit-loss (owner-only) — subset of SalesReport. */
export interface ProfitLossReport {
  from: string;
  to: string;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  days: DailySummary[];
}

/** One row of GET /api/v1/reports/movers. */
export interface MoverRow {
  productId: string;
  name?: string;
  unitsSold: number;
  revenue: number;
}

/** A cross-branch stock movement (GET/POST /api/v1/transfers). */
export interface StockTransfer {
  id: string;
  tenantId: string;
  productId: string;
  fromBranchId: string;
  toBranchId: string;
  fromBatchId: string;
  toBatchId: string;
  batchNo: string;
  expiryDate: string;
  qty: number;
  performedBy: string;
  note?: string;
  createdAt: string;
}

/** A programmatic API token (GET /api/v1/api-tokens). Secret is shown once only. */
export interface ApiToken {
  id: string;
  name: string;
  prefix: string;
  role: Role;
  lastUsedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
  isActive: boolean;
  createdAt: string;
}

/** Tenant white-label branding (GET/PUT /api/v1/tenants/branding — Platinum). */
export interface TenantBranding {
  businessName?: string;
  logoUrl?: string;
  primaryColor?: string;
  addressLine?: string;
  phone?: string;
  invoiceFooter?: string;
}

/** GET /api/v1/customers/:id/prescriptions (Platinum). */
export interface PrescriptionHistory {
  customerId: string;
  name: string;
  phone?: string;
  prescriptions: Prescription[];
}

/** Shape of GET /api/v1/reports/dashboard (best-effort — fields optional). */
export interface DashboardReport {
  period?: { from: string; to: string };
  totals?: {
    revenue: number;
    cost: number;
    grossProfit: number;
    due: number;
    transactions: number;
  };
  lowStockCount?: number;
  nearExpiryCount?: number;
  topMovers?: Array<{ productId: string; name?: string; unitsSold: number; revenue: number }>;
  outstandingReceivable?: number;
  outstandingPayable?: number;
}

/** Normalised server error surfaced to UI (mapped in services/api.ts). */
export interface ApiErrorShape {
  status: number;
  message: string;
  fieldErrors?: Record<string, string>;
}
