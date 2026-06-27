import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks';

/**
 * Route gate for the authenticated app. Assumes session bootstrap has already
 * settled (handled in `App` before rendering routes), so here we only check the
 * final state and redirect to /login if unauthenticated.
 */
export function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
