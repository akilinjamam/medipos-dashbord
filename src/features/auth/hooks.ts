import { useAppSelector } from '@/app/hooks';
import type { Role } from '@/types/api';
import { PLAN_FEATURES, type FeatureName } from './planFeatures';

/** Current user, tenant, auth status and a convenience `isAuthenticated`. */
export function useAuth() {
  const { user, tenant, status, accessToken } = useAppSelector((s) => s.auth);
  return {
    user,
    tenant,
    status,
    isAuthenticated: status === 'authenticated' && Boolean(accessToken),
  };
}

/** True if the current user's role is in `roles`. */
export function useHasRole(roles: Role[]): boolean {
  const role = useAppSelector((s) => s.auth.user?.role);
  return Boolean(role && roles.includes(role));
}

/**
 * Whether the current tenant's plan enables `feature`. Defaults to `true` when
 * the tenant/plan is unknown so the UI doesn't hide things spuriously — the
 * server still enforces the real gate.
 */
export function useFeature(feature: FeatureName): boolean {
  const plan = useAppSelector((s) => s.auth.tenant?.plan);
  if (!plan) return true;
  return PLAN_FEATURES[plan][feature];
}
