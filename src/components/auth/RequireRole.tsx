import { Navigate, Outlet } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Role } from '@/types/api';
import { useHasRole } from '@/features/auth/hooks';

/**
 * Role gate. Use as a route element (renders <Outlet/>) or wrapping children.
 * Profit/loss, user management and API tokens are owner-only; most operations
 * are owner+manager.
 */
export function RequireRole({
  roles,
  children,
  fallback,
}: {
  roles: Role[];
  children?: ReactNode;
  fallback?: ReactNode;
}) {
  const allowed = useHasRole(roles);

  if (!allowed) {
    if (children) return <>{fallback ?? null}</>;
    return <Navigate to="/403" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
