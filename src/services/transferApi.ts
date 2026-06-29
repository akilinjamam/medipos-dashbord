import { api } from './api';
import type { DataResponse, StockTransfer } from '@/types/api';

export interface ListTransfersQuery {
  branchId?: string;
  productId?: string;
}

export interface CreateTransferInput {
  /** Source batch (its branch is the origin). */
  batchId: string;
  toBranchId: string;
  qty: number;
  note?: string;
}

/**
 * Cross-branch stock transfers (Platinum/multi-branch). The server moves stock
 * transactionally (decrements the source batch, FEFO-merges into the
 * destination), so a successful create has already changed batch stock.
 */
export const transferApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listTransfers: builder.query<StockTransfer[], ListTransfersQuery | void>({
      query: (params) => ({ url: '/transfers', params: params ?? undefined }),
      transformResponse: (res: DataResponse<StockTransfer[]>) => res.data,
      providesTags: [{ type: 'Batch', id: 'TRANSFERS' }],
    }),

    createTransfer: builder.mutation<StockTransfer, CreateTransferInput>({
      query: (body) => ({ url: '/transfers', method: 'POST', body }),
      transformResponse: (res: DataResponse<StockTransfer>) => res.data,
      invalidatesTags: [
        { type: 'Batch', id: 'TRANSFERS' },
        { type: 'Batch', id: 'LIST' },
      ],
    }),
  }),
});

export const { useListTransfersQuery, useCreateTransferMutation } = transferApi;
