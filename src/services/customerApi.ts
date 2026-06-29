import { api } from './api';
import type { Customer, DataResponse, PrescriptionHistory } from '@/types/api';

export type CustomerSortField = 'name' | 'dueBalance' | 'createdAt';

export interface ListCustomersQuery {
  search?: string;
  hasDue?: boolean;
  sortBy?: CustomerSortField;
  sortDir?: 'asc' | 'desc';
}

export interface CustomerInput {
  name: string;
  phone?: string;
  dueBalance?: number;
}

export interface AddPrescriptionInput {
  date?: string;
  doctorName?: string;
  notes?: string;
  fileKey?: string;
}

/**
 * Customers directory + receivable ledger. List is a flat array filtered by
 * search / hasDue server-side. `settleDue` records a customer payment against
 * their outstanding due (owner/manager). Prescription history is Platinum.
 */
export const customerApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listCustomers: builder.query<Customer[], ListCustomersQuery | void>({
      query: (params) => ({ url: '/customers', params: params ?? undefined }),
      transformResponse: (res: DataResponse<Customer[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((c) => ({ type: 'Customer' as const, id: c.id })),
              { type: 'Customer' as const, id: 'LIST' },
            ]
          : [{ type: 'Customer' as const, id: 'LIST' }],
    }),

    createCustomer: builder.mutation<Customer, CustomerInput>({
      query: (body) => ({ url: '/customers', method: 'POST', body }),
      transformResponse: (res: DataResponse<Customer>) => res.data,
      invalidatesTags: [{ type: 'Customer', id: 'LIST' }],
    }),

    updateCustomer: builder.mutation<Customer, { id: string; body: Partial<CustomerInput> & { isActive?: boolean } }>({
      query: ({ id, body }) => ({ url: `/customers/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Customer>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Customer', id },
        { type: 'Customer', id: 'LIST' },
      ],
    }),

    settleCustomerDue: builder.mutation<Customer, { id: string; amount: number }>({
      query: ({ id, amount }) => ({ url: `/customers/${id}/settle-due`, method: 'POST', body: { amount } }),
      transformResponse: (res: DataResponse<Customer>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Customer', id },
        { type: 'Customer', id: 'LIST' },
      ],
    }),

    // Prescription history (Platinum `prescriptionHistory`). Read is feature-gated.
    prescriptionHistory: builder.query<PrescriptionHistory, string>({
      query: (id) => ({ url: `/customers/${id}/prescriptions` }),
      transformResponse: (res: DataResponse<PrescriptionHistory>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'Customer', id: `rx-${id}` }],
    }),

    addPrescription: builder.mutation<Customer, { id: string; body: AddPrescriptionInput }>({
      query: ({ id, body }) => ({ url: `/customers/${id}/prescriptions`, method: 'POST', body }),
      transformResponse: (res: DataResponse<Customer>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Customer', id: `rx-${id}` },
        { type: 'Customer', id },
      ],
    }),
  }),
});

export const {
  useListCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useSettleCustomerDueMutation,
  usePrescriptionHistoryQuery,
  useAddPrescriptionMutation,
} = customerApi;
