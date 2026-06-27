import { api } from './api';
import type { Branch, DataResponse } from '@/types/api';

/**
 * Branches. The server returns the full list (no pagination) since a tenant's
 * branch count is plan-capped and small. Used both by the Branches page and as
 * a lookup/picker for batch/stock screens.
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
  }),
});

export const { useListBranchesQuery } = branchApi;
