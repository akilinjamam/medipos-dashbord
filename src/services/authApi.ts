import { api } from './api';
import type { DataResponse, LoginRequest, LoginResponse, PublicUser } from '@/types/api';

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: (res: DataResponse<LoginResponse>) => res.data,
      invalidatesTags: ['Auth'],
    }),

    /** Current user from a valid access token. Tenant/plan are fetched separately. */
    me: builder.query<PublicUser, void>({
      query: () => ({ url: '/auth/me' }),
      transformResponse: (res: DataResponse<PublicUser>) => res.data,
      providesTags: ['Auth'],
    }),

    logout: builder.mutation<void, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const { useLoginMutation, useMeQuery, useLazyMeQuery, useLogoutMutation } = authApi;
