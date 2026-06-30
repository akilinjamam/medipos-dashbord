import { api } from './api';
import type { DataResponse, Purchase, PurchaseStatus } from '@/types/api';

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
  }),
});

export const {
  useListPurchasesQuery,
  useGetPurchaseQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useReceivePurchaseMutation,
  useCancelPurchaseMutation,
} = purchaseApi;
