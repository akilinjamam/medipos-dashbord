import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { Mutex } from './mutex';
import { env } from '@/lib/env';
import { loggedOut, tokenRefreshed, subscriptionLapsed } from '@/features/auth/authSlice';
import { maintenanceStarted } from '@/features/ui/uiSlice';
import { getApiErrorCode, getErrorMessage, MAINTENANCE_MODE, SUBSCRIPTION_EXPIRED } from '@/lib/apiError';
import type { RootState } from '@/app/store';
import type { DataResponse, RefreshResponse } from '@/types/api';

/**
 * RTK Query base. Bearer token comes from the in-memory auth slice; the refresh
 * cookie is sent automatically via `credentials: 'include'`.
 */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiBaseUrl,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

// Single-flight guard so a burst of 401s triggers exactly one refresh call.
const refreshMutex = new Mutex();

/**
 * Wraps the base query with silent-refresh: on a 401 it calls
 * `POST /auth/refresh` once (cookie-based), stores the new access token, and
 * replays the original request. If refresh fails the session is cleared.
 */
const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, apiCtx, extraOptions) => {
  await refreshMutex.waitForUnlock();
  let result = await rawBaseQuery(args, apiCtx, extraOptions);

  // Subscription enforcement: the server 402s every business route for lapsed
  // tenants (auth/subscriptions/tenants stay exempt, so no redirect loops).
  if (result.error?.status === 402 && getApiErrorCode(result.error) === SUBSCRIPTION_EXPIRED) {
    apiCtx.dispatch(subscriptionLapsed());
  }

  // Platform maintenance: any 503 + MAINTENANCE_MODE swaps the app for the
  // maintenance page (App.tsx) until /platform/status reports recovery.
  if (result.error?.status === 503 && getApiErrorCode(result.error) === MAINTENANCE_MODE) {
    apiCtx.dispatch(maintenanceStarted(getErrorMessage(result.error)));
  }

  if (result.error?.status !== 401) return result;

  // Don't try to refresh the refresh/login endpoints themselves.
  const url = typeof args === 'string' ? args : args.url;
  if (url.includes('/auth/refresh') || url.includes('/auth/login')) return result;

  if (!refreshMutex.isLocked()) {
    const release = await refreshMutex.acquire();
    try {
      const refresh = await rawBaseQuery(
        { url: '/auth/refresh', method: 'POST' },
        apiCtx,
        extraOptions,
      );
      const payload = (refresh.data as DataResponse<RefreshResponse> | undefined)?.data;
      if (payload?.accessToken) {
        apiCtx.dispatch(tokenRefreshed(payload.accessToken));
        result = await rawBaseQuery(args, apiCtx, extraOptions);
      } else {
        apiCtx.dispatch(loggedOut());
      }
    } finally {
      release();
    }
  } else {
    // Another call is refreshing — wait, then replay with the new token.
    await refreshMutex.waitForUnlock();
    result = await rawBaseQuery(args, apiCtx, extraOptions);
  }

  return result;
};

/** Cache tags — one per resource so mutations can invalidate precisely. */
export const apiTags = [
  'Auth',
  'Tenant',
  'Branch',
  'User',
  'Product',
  'Batch',
  'Supplier',
  'Purchase',
  'Sale',
  'Customer',
  'Report',
  'Subscription',
  'UpgradeRequest',
  'Notification',
  'ApiToken',
  'Branding',
] as const;

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: apiTags,
  endpoints: () => ({}),
});
