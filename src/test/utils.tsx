import type { ReactElement, ReactNode } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { render, type RenderResult } from '@testing-library/react';
import authReducer from '@/features/auth/authSlice';
import type { Plan, PublicUser, Role, Tenant } from '@/types/api';

/** A minimal authenticated `PublicUser` for tests. */
export function makeUser(role: Role): PublicUser {
  return { id: 'u1', tenantId: 't1', name: 'Test User', phone: '01700000000', role };
}

/** A minimal `Tenant` on the given plan. */
export function makeTenant(plan: Plan): Tenant {
  return { id: 't1', name: 'Test Pharmacy', plan, branchLimit: 1, userLimit: 3 };
}

interface Options {
  role?: Role;
  plan?: Plan;
  /** Override: render with no user/tenant at all. */
  anonymous?: boolean;
}

/**
 * Render a component with a Redux store whose auth slice is preloaded for the
 * given role/plan. Only the `auth` reducer is wired — enough for the gating
 * hooks (`useHasRole` / `useFeature`), which read `state.auth` only.
 */
export function renderWithStore(ui: ReactElement, opts: Options = {}): RenderResult {
  const { role, plan, anonymous } = opts;
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        accessToken: anonymous ? null : 'test-token',
        user: anonymous ? null : role ? makeUser(role) : null,
        tenant: anonymous ? null : plan ? makeTenant(plan) : null,
        status: anonymous ? ('unauthenticated' as const) : ('authenticated' as const),
        subscriptionExpired: false,
      },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  }

  return render(ui, { wrapper: Wrapper });
}
