import { api } from './api';
import type {
  DataResponse,
  Sale,
  SaleReturn,
  StoredObject,
} from '@/types/api';

export type SaleSortField = 'createdAt' | 'totalAmount' | 'dueAmount';

export interface ListSalesQuery {
  page?: number;
  limit?: number;
  branchId?: string;
  customerId?: string;
  /** ISO date (inclusive lower bound). */
  from?: string;
  /** ISO date (inclusive upper bound). */
  to?: string;
  sortBy?: SaleSortField;
  sortDir?: 'asc' | 'desc';
}

export interface ListReturnsQuery {
  page?: number;
  limit?: number;
  branchId?: string;
  saleId?: string;
  from?: string;
  to?: string;
}

/**
 * Sales history & returns. The server's list endpoints return a flat array
 * (`{ data: [...] }`) with no total — pagination is cursor-style: a full page
 * (`length === limit`) implies there may be more.
 */
export const saleApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listSales: builder.query<Sale[], ListSalesQuery>({
      query: (params) => ({ url: '/sales', params }),
      transformResponse: (res: DataResponse<Sale[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((s) => ({ type: 'Sale' as const, id: s.id })),
              { type: 'Sale' as const, id: 'LIST' },
            ]
          : [{ type: 'Sale' as const, id: 'LIST' }],
    }),

    getSale: builder.query<Sale, string>({
      query: (id) => ({ url: `/sales/${id}` }),
      transformResponse: (res: DataResponse<Sale>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'Sale', id }],
    }),

    listReturns: builder.query<SaleReturn[], ListReturnsQuery>({
      query: (params) => ({ url: '/sales/returns', params }),
      transformResponse: (res: DataResponse<SaleReturn[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((r) => ({ type: 'Sale' as const, id: `return-${r.id}` })),
              { type: 'Sale' as const, id: 'RETURNS' },
            ]
          : [{ type: 'Sale' as const, id: 'RETURNS' }],
    }),

    getReturn: builder.query<SaleReturn, string>({
      query: (returnId) => ({ url: `/sales/returns/${returnId}` }),
      transformResponse: (res: DataResponse<SaleReturn>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'Sale', id: `return-${id}` }],
    }),

    // Generates + stores the invoice PDF, returning a retrievable URL.
    generateInvoice: builder.mutation<StoredObject, string>({
      query: (id) => ({ url: `/sales/${id}/invoice` }),
      transformResponse: (res: DataResponse<StoredObject>) => res.data,
    }),
  }),
});

export const {
  useListSalesQuery,
  useGetSaleQuery,
  useListReturnsQuery,
  useGetReturnQuery,
  useGenerateInvoiceMutation,
} = saleApi;
