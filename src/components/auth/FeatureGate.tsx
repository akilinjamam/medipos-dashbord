import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useFeature } from '@/features/auth/hooks';
import type { FeatureName } from '@/features/auth/planFeatures';

/**
 * Plan-feature gate (mirrors the server's single PLAN_FEATURES map). Use as a
 * route element or inline wrapper. UI-only — the server still enforces the gate.
 */
export function FeatureGate({
  feature,
  children,
  fallback,
}: {
  feature: FeatureName;
  children?: ReactNode;
  fallback?: ReactNode;
}) {
  const enabled = useFeature(feature);

  if (!enabled) {
    if (children) return <>{fallback ?? null}</>;
    return <Navigate to="/upgrade" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
