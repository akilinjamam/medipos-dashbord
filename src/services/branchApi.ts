import { api } from './api';
import type { Branch, DataResponse } from '@/types/api';

export interface BranchInput {
  name: string;
  address?: string;
  phone?: string;
  isMainBranch?: boolean;
}

/**
 * Branches. The server returns the full list (no pagination) since a tenant's
 * branch count is plan-capped and small. Mutations are owner/manager only; the
 * numeric `branchLimit` is enforced server-side (surface the error).
 */
export const branchApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listBranches: builder.query<Branch[], void>({
      query: () => ({ url: '/branches' }),
      transformResponse: (res: DataResponse<Branch[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((b) => ({ type: 'Branch' as const, id: b.id })),
              { type: 'Branch' as const, id: 'LIST' },
            ]
          : [{ type: 'Branch' as const, id: 'LIST' }],
    }),

    createBranch: builder.mutation<Branch, BranchInput>({
      query: (body) => ({ url: '/branches', method: 'POST', body }),
      transformResponse: (res: DataResponse<Branch>) => res.data,
      invalidatesTags: [{ type: 'Branch', id: 'LIST' }],
    }),

    updateBranch: builder.mutation<Branch, { id: string; body: Partial<BranchInput> & { isActive?: boolean } }>({
      query: ({ id, body }) => ({ url: `/branches/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Branch>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Branch', id },
        { type: 'Branch', id: 'LIST' },
      ],
    }),
  }),
});

export const { useListBranchesQuery, useCreateBranchMutation, useUpdateBranchMutation } = branchApi;
