import { api } from './api';
import { pdfResponseHandler, type PdfExportResult } from '@/lib/pdfExport';
import type {
  Batch,
  DataResponse,
  FefoAllocation,
  LowStockRow,
} from '@/types/api';

export interface ListBatchesQuery {
  productId?: string;
  branchId?: string;
  /** true = only batches with stock, false = depleted batches. */
  inStock?: boolean;
}

/** Mirrors server createBatchSchema (batch.validation.ts). */
export interface CreateBatchInput {
  productId: string;
  branchId: string;
  batchNo: string;
  expiryDate: string;
  costPrice: number;
  sellPrice: number;
  quantityInStock: number;
  supplierId?: string;
  purchaseDate?: string;
}

/** Stock-in only adjusts qty/prices/expiry; product/branch/batchNo are immutable. */
export interface UpdateBatchInput {
  expiryDate?: string;
  costPrice?: number;
  sellPrice?: number;
  quantityInStock?: number;
}

export interface NearExpiryQuery {
  branchId?: string;
  withinDays?: number;
}

export interface FefoQuery {
  productId: string;
  branchId: string;
  quantity: number;
}

/**
 * Batches / stock. The list endpoints return the full filtered set (no
 * pagination — they're already scoped by product/branch and ordered by expiry
 * for FEFO). Mutations are owner/manager only (enforced server-side).
 */
export const batchApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listBatches: builder.query<Batch[], ListBatchesQuery | void>({
      query: (params) => ({ url: '/batches', params: params ?? undefined }),
      transformResponse: (res: DataResponse<Batch[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((b) => ({ type: 'Batch' as const, id: b.id })),
              { type: 'Batch' as const, id: 'LIST' },
            ]
          : [{ type: 'Batch' as const, id: 'LIST' }],
    }),

    nearExpiryBatches: builder.query<Batch[], NearExpiryQuery | void>({
      query: (params) => ({ url: '/batches/near-expiry', params: params ?? undefined }),
      transformResponse: (res: DataResponse<Batch[]>) => res.data,
      providesTags: [{ type: 'Batch', id: 'LIST' }],
    }),

    lowStockBatches: builder.query<LowStockRow[], { branchId?: string } | void>({
      query: (params) => ({ url: '/batches/low-stock', params: params ?? undefined }),
      transformResponse: (res: DataResponse<LowStockRow[]>) => res.data,
      providesTags: [{ type: 'Batch', id: 'LIST' }],
    }),

    fefoPlan: builder.query<FefoAllocation, FefoQuery>({
      query: (params) => ({ url: '/batches/fefo', params }),
      transformResponse: (res: DataResponse<FefoAllocation>) => res.data,
    }),

    createBatch: builder.mutation<Batch, CreateBatchInput>({
      query: (body) => ({ url: '/batches', method: 'POST', body }),
      transformResponse: (res: DataResponse<Batch>) => res.data,
      invalidatesTags: [{ type: 'Batch', id: 'LIST' }],
    }),

    updateBatch: builder.mutation<Batch, { id: string; body: UpdateBatchInput }>({
      query: ({ id, body }) => ({ url: `/batches/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Batch>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Batch', id },
        { type: 'Batch', id: 'LIST' },
      ],
    }),

    deleteBatch: builder.mutation<void, string>({
      query: (id) => ({ url: `/batches/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Batch', id: 'LIST' }],
    }),

    // Exports the batches/stock PDF (honouring the list filters). Returns a stored
    // URL (S3) or a direct download (no S3) — see pdfResponseHandler.
    exportBatchesPdf: builder.mutation<PdfExportResult, ListBatchesQuery | void>({
      query: (params) => ({
        url: '/batches/pdf',
        params: params ?? undefined,
        responseHandler: pdfResponseHandler,
      }),
    }),
  }),
});

export const {
  useListBatchesQuery,
  useNearExpiryBatchesQuery,
  useLowStockBatchesQuery,
  useLazyFefoPlanQuery,
  useCreateBatchMutation,
  useUpdateBatchMutation,
  useDeleteBatchMutation,
  useExportBatchesPdfMutation,
} = batchApi;
