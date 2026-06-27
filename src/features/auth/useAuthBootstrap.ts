import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useMeQuery } from '@/services/authApi';
import { useCurrentTenantQuery } from '@/services/tenantApi';
import { loggedOut, tenantLoaded, userLoaded } from './authSlice';

/**
 * Rehydrates the session on app boot.
 *
 * The access token is memory-only, so after a reload we have nothing. We just
 * fire `/auth/me`: with no token it 401s, which `baseQueryWithReauth` turns into
 * a silent `/auth/refresh` (cookie-based) + retry. If the cookie is valid we get
 * the user back and a fresh access token is already in the store; otherwise the
 * query errors and we settle as logged-out.
 *
 * Returns `isBootstrapping` so the app can show a splash until auth is decided.
 */
export function useAuthBootstrap() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);

  const { data: user, isLoading, isSuccess, isError } = useMeQuery();

  useEffect(() => {
    if (isSuccess && user) dispatch(userLoaded(user));
  }, [isSuccess, user, dispatch]);

  useEffect(() => {
    if (isError) dispatch(loggedOut());
  }, [isError, dispatch]);

  // Plan/tenant info is needed for feature gating; fetch once authenticated.
  // Tolerant: if the endpoint isn't available the UI just doesn't pre-gate
  // (the server still enforces plan limits).
  const { data: tenant } = useCurrentTenantQuery(undefined, {
    skip: status !== 'authenticated',
  });

  useEffect(() => {
    if (tenant) dispatch(tenantLoaded(tenant));
  }, [tenant, dispatch]);

  return { isBootstrapping: isLoading };
}
