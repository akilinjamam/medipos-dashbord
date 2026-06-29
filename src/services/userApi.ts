import { api } from './api';
import type { DataResponse, Role, Staff } from '@/types/api';

export interface ListUsersQuery {
  role?: Role;
  branchId?: string;
  isActive?: boolean;
}

export interface CreateUserInput {
  name: string;
  phone: string;
  email?: string;
  password: string;
  role: Role;
  branchId?: string;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
  branchId?: string;
  isActive?: boolean;
}

/**
 * Staff/users. List is a flat array (no pagination). Deactivation is a
 * soft-delete (`DELETE` → `isActive: false`) and is owner-only server-side.
 */
export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listUsers: builder.query<Staff[], ListUsersQuery | void>({
      query: (params) => ({ url: '/users', params: params ?? undefined }),
      transformResponse: (res: DataResponse<Staff[]>) => res.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map((u) => ({ type: 'User' as const, id: u.id })),
              { type: 'User' as const, id: 'LIST' },
            ]
          : [{ type: 'User' as const, id: 'LIST' }],
    }),

    createUser: builder.mutation<Staff, CreateUserInput>({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      transformResponse: (res: DataResponse<Staff>) => res.data,
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),

    updateUser: builder.mutation<Staff, { id: string; body: UpdateUserInput }>({
      query: ({ id, body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Staff>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),

    deactivateUser: builder.mutation<void, string>({
      query: (id) => ({ url: `/users/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useListUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeactivateUserMutation,
} = userApi;
