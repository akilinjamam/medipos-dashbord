import { api } from './api';
import type { DataResponse, Supplier } from '@/types/api';

export type SupplierSortField = 'name' | 'dueBalance' | 'createdAt';

export interface ListSuppliersQuery {
  sortBy?: SupplierSortField;
  sortDir?: 'asc' | 'desc';
}

export interface SupplierInput {
  name: string;
  phone?: string;
  address?: string;
  dueBalance?: number;
}

/**
 * Suppliers directory + payable ledger. List is a flat array. `settleDue`
 * records a payment against the supplier's outstanding due (owner/manager);
 * the server allocates it across the supplier's unpaid POs oldest-first, so
 * it also moves purchase payment data (hence the Purchase tag invalidation).
 */
export const supplierApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listSuppliers: builder.query<Supplier[], ListSuppliersQuery | void>({
      query: (params) => ({ url: '/suppliers', params: params ?? undefined }),
      transformResponse: (res: DataResponse<Supplier[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((s) => ({ type: 'Supplier' as const, id: s.id })),
              { type: 'Supplier' as const, id: 'LIST' },
            ]
          : [{ type: 'Supplier' as const, id: 'LIST' }],
    }),

    createSupplier: builder.mutation<Supplier, SupplierInput>({
      query: (body) => ({ url: '/suppliers', method: 'POST', body }),
      transformResponse: (res: DataResponse<Supplier>) => res.data,
      invalidatesTags: [{ type: 'Supplier', id: 'LIST' }],
    }),

    updateSupplier: builder.mutation<Supplier, { id: string; body: Partial<SupplierInput> & { isActive?: boolean } }>({
      query: ({ id, body }) => ({ url: `/suppliers/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Supplier>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Supplier', id },
        { type: 'Supplier', id: 'LIST' },
      ],
    }),

    settleSupplierDue: builder.mutation<Supplier, { id: string; amount: number }>({
      query: ({ id, amount }) => ({ url: `/suppliers/${id}/settle-due`, method: 'POST', body: { amount } }),
      transformResponse: (res: DataResponse<Supplier>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Supplier', id },
        { type: 'Supplier', id: 'LIST' },
        { type: 'Purchase', id: 'LIST' },
        { type: 'Purchase', id: 'PAYMENTS' },
      ],
    }),
  }),
});

export const {
  useListSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useSettleSupplierDueMutation,
} = supplierApi;
