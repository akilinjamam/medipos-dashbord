import { api } from './api';
import { userLoaded } from '@/features/auth/authSlice';
import type {
  DataResponse,
  LoginRequest,
  LoginResponse,
  PublicUser,
  SignupRequest,
  SignupResponse,
} from '@/types/api';

/** Self-service profile edit (name/email only — role/branch/phone are managed). */
export interface UpdateProfileInput {
  name?: string;
  email?: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    /** Public self-signup: tenant + Main Branch + owner in one call, auto-login. */
    signup: builder.mutation<SignupResponse, SignupRequest>({
      query: (body) => ({ url: '/auth/signup', method: 'POST', body }),
      transformResponse: (res: DataResponse<SignupResponse>) => res.data,
      invalidatesTags: ['Auth'],
    }),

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

    /** Update own name/email. Syncs the in-memory auth slice so the topbar/avatar refresh. */
    updateProfile: builder.mutation<PublicUser, UpdateProfileInput>({
      query: (body) => ({ url: '/auth/me', method: 'PATCH', body }),
      transformResponse: (res: DataResponse<PublicUser>) => res.data,
      invalidatesTags: ['Auth'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(userLoaded(data));
      },
    }),

    /** Change own password (verifies the current one server-side). Returns 204. */
    changePassword: builder.mutation<void, ChangePasswordInput>({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
    }),

    logout: builder.mutation<void, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const {
  useSignupMutation,
  useLoginMutation,
  useMeQuery,
  useLazyMeQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useLogoutMutation,
} = authApi;
