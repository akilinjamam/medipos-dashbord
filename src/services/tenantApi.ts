import { api } from './api';
import type { DataResponse, Tenant } from '@/types/api';

/**
 * Tenant/plan info. `/auth/me` only returns the user, so plan-gated UI reads the
 * tenant here. The server's `/tenants` surface may be admin-scoped; the query is
 * tolerant (a failure simply leaves plan features ungated-by-default in the UI,
 * while the server still enforces them).
 */
export const tenantApi = api.injectEndpoints({
  endpoints: (builder) => ({
    currentTenant: builder.query<Tenant, void>({
      query: () => ({ url: '/tenants/me' }),
      transformResponse: (res: DataResponse<Tenant>) => res.data,
      providesTags: ['Tenant'],
    }),
  }),
});

export const { useCurrentTenantQuery } = tenantApi;
