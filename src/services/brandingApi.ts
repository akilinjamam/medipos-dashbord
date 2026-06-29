import { api } from './api';
import type { DataResponse, TenantBranding } from '@/types/api';

/**
 * White-label branding (Platinum `whiteLabeling`). `GET` is open to the
 * authenticated tenant; `PUT` is owner-only and feature-gated server-side. The
 * branding is applied to generated invoice/report PDFs.
 */
export const brandingApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getBranding: builder.query<TenantBranding, void>({
      query: () => ({ url: '/tenants/branding' }),
      transformResponse: (res: DataResponse<TenantBranding>) => res.data ?? {},
      providesTags: ['Branding'],
    }),

    updateBranding: builder.mutation<TenantBranding, TenantBranding>({
      query: (body) => ({ url: '/tenants/branding', method: 'PUT', body }),
      transformResponse: (res: DataResponse<TenantBranding>) => res.data,
      invalidatesTags: ['Branding'],
    }),
  }),
});

export const { useGetBrandingQuery, useUpdateBrandingMutation } = brandingApi;
