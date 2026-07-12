import { api } from './api';
import type {
  DataResponse,
  Purchase,
  PurchasePayment,
  PurchaseReturn,
  PurchaseStatus,
} from '@/types/api';

export type PurchaseSortField = 'createdAt' | 'totalAmount';

export interface ListPurchasesQuery {
  branchId?: string;
  supplierId?: string;
  status?: PurchaseStatus;
  sortBy?: PurchaseSortField;
  sortDir?: 'asc' | 'desc';
}

export interface PurchaseItemInput {
  productId: string;
  batchNo: string;
  qty: number;
  costPrice: number;
  sellPrice: number;
  expiryDate: string;
}

export interface CreatePurchaseInput {
  branchId: string;
  supplierId: string;
  items: PurchaseItemInput[];
  amountPaid: number;
}

export interface UpdatePurchaseInput extends CreatePurchaseInput {
  id: string;
}

export interface PurchaseReturnItemInput {
  productId: string;
  batchNo: string;
  qty: number;
}

export interface CreatePurchaseReturnInput {
  purchaseId: string;
  items: PurchaseReturnItemInput[];
  reason: string;
}

export interface ListPurchasePaymentsQuery {
  purchaseId?: string;
  supplierId?: string;
}

export interface RecordPurchasePaymentInput {
  purchaseId: string;
  amount: number;
  note?: string;
}

/**
 * Purchase orders + goods receipt. Creating a PO records intent; `receive` runs
 * a server transaction that creates batches and raises the supplier due, then
 * flips status to `received`. `cancel` voids a still-pending PO. Owner/manager.
 */
export const purchaseApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listPurchases: builder.query<Purchase[], ListPurchasesQuery | void>({
      query: (params) => ({ url: '/purchases', params: params ?? undefined }),
      transformResponse: (res: DataResponse<Purchase[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((p) => ({ type: 'Purchase' as const, id: p.id })),
              { type: 'Purchase' as const, id: 'LIST' },
            ]
          : [{ type: 'Purchase' as const, id: 'LIST' }],
    }),

    getPurchase: builder.query<Purchase, string>({
      query: (id) => ({ url: `/purchases/${id}` }),
      transformResponse: (res: DataResponse<Purchase>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'Purchase', id }],
    }),

    createPurchase: builder.mutation<Purchase, CreatePurchaseInput>({
      query: (body) => ({ url: '/purchases', method: 'POST', body }),
      transformResponse: (res: DataResponse<Purchase>) => res.data,
      invalidatesTags: [{ type: 'Purchase', id: 'LIST' }],
    }),

    // Full edit of a still-pending PO. Server rejects edits once received/cancelled.
    updatePurchase: builder.mutation<Purchase, UpdatePurchaseInput>({
      query: ({ id, ...body }) => ({ url: `/purchases/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Purchase>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Purchase', id },
        { type: 'Purchase', id: 'LIST' },
      ],
    }),

    // Goods receipt → creates batches + raises supplier due (Batch/Supplier change too).
    receivePurchase: builder.mutation<Purchase, string>({
      query: (id) => ({ url: `/purchases/${id}/receive`, method: 'POST' }),
      transformResponse: (res: DataResponse<Purchase>) => res.data,
      invalidatesTags: (_r, _e, id) => [
        { type: 'Purchase', id },
        { type: 'Purchase', id: 'LIST' },
        { type: 'Batch', id: 'LIST' },
        { type: 'Supplier', id: 'LIST' },
      ],
    }),

    cancelPurchase: builder.mutation<Purchase, string>({
      query: (id) => ({ url: `/purchases/${id}/cancel`, method: 'POST' }),
      transformResponse: (res: DataResponse<Purchase>) => res.data,
      invalidatesTags: (_r, _e, id) => [
        { type: 'Purchase', id },
        { type: 'Purchase', id: 'LIST' },
      ],
    }),

    listPurchaseReturns: builder.query<PurchaseReturn[], string>({
      query: (purchaseId) => ({ url: `/purchases/${purchaseId}/returns` }),
      transformResponse: (res: DataResponse<PurchaseReturn[]>) => res.data,
      providesTags: (_r, _e, purchaseId) => [
        { type: 'Purchase', id: `${purchaseId}-RETURNS` },
      ],
    }),

    listAllPurchaseReturns: builder.query<PurchaseReturn[], { supplierId?: string } | void>({
      query: (params) => ({ url: '/purchases/returns', params: params ?? undefined }),
      transformResponse: (res: DataResponse<PurchaseReturn[]>) => res.data,
      providesTags: [{ type: 'Purchase', id: 'RETURNS' }],
    }),

    listPurchasePayments: builder.query<PurchasePayment[], ListPurchasePaymentsQuery | void>({
      query: (params) => ({ url: '/purchases/payments', params: params ?? undefined }),
      transformResponse: (res: DataResponse<PurchasePayment[]>) => res.data,
      providesTags: [{ type: 'Purchase', id: 'PAYMENTS' }],
    }),

    // Payment installment against a received PO → bumps its amountPaid and settles supplier due.
    recordPurchasePayment: builder.mutation<PurchasePayment, RecordPurchasePaymentInput>({
      query: ({ purchaseId, ...body }) => ({
        url: `/purchases/${purchaseId}/payments`,
        method: 'POST',
        body,
      }),
      transformResponse: (res: DataResponse<PurchasePayment>) => res.data,
      invalidatesTags: (_r, _e, { purchaseId }) => [
        { type: 'Purchase', id: purchaseId },
        { type: 'Purchase', id: 'LIST' },
        { type: 'Purchase', id: 'PAYMENTS' },
        { type: 'Supplier', id: 'LIST' },
      ],
    }),

    // Debit note against a received PO → removes stock, credits supplier due.
    createPurchaseReturn: builder.mutation<PurchaseReturn, CreatePurchaseReturnInput>({
      query: ({ purchaseId, ...body }) => ({
        url: `/purchases/${purchaseId}/returns`,
        method: 'POST',
        body,
      }),
      transformResponse: (res: DataResponse<PurchaseReturn>) => res.data,
      invalidatesTags: (_r, _e, { purchaseId }) => [
        { type: 'Purchase', id: purchaseId },
        { type: 'Purchase', id: `${purchaseId}-RETURNS` },
        { type: 'Purchase', id: 'RETURNS' },
        { type: 'Batch', id: 'LIST' },
        { type: 'Supplier', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useListPurchasesQuery,
  useGetPurchaseQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useReceivePurchaseMutation,
  useCancelPurchaseMutation,
  useListPurchaseReturnsQuery,
  useCreatePurchaseReturnMutation,
  useListAllPurchaseReturnsQuery,
  useListPurchasePaymentsQuery,
  useRecordPurchasePaymentMutation,
} = purchaseApi;
