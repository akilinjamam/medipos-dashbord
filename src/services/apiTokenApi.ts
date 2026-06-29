import { api } from './api';
import type { ApiToken, DataResponse, Role } from '@/types/api';

export interface CreateApiTokenInput {
  name: string;
  role?: Role;
  expiresInDays?: number;
}

/** The one-time secret returned on creation (never retrievable again). */
export interface IssuedApiToken {
  token: string;
  id: string;
  prefix: string;
}

/**
 * Programmatic API tokens (Platinum `apiAccess`, owner-only). The plaintext
 * token is returned exactly once on creation — surface it immediately and never
 * store it. Listing returns metadata only.
 */
export const apiTokenApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listApiTokens: builder.query<ApiToken[], void>({
      query: () => ({ url: '/api-tokens' }),
      transformResponse: (res: DataResponse<ApiToken[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((t) => ({ type: 'ApiToken' as const, id: t.id })),
              { type: 'ApiToken' as const, id: 'LIST' },
            ]
          : [{ type: 'ApiToken' as const, id: 'LIST' }],
    }),

    createApiToken: builder.mutation<IssuedApiToken, CreateApiTokenInput>({
      query: (body) => ({ url: '/api-tokens', method: 'POST', body }),
      transformResponse: (res: DataResponse<IssuedApiToken>) => res.data,
      invalidatesTags: [{ type: 'ApiToken', id: 'LIST' }],
    }),

    revokeApiToken: builder.mutation<void, string>({
      query: (id) => ({ url: `/api-tokens/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'ApiToken', id: 'LIST' }],
    }),
  }),
});

export const {
  useListApiTokensQuery,
  useCreateApiTokenMutation,
  useRevokeApiTokenMutation,
} = apiTokenApi;
