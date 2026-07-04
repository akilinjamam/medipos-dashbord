import { describe, it, expect } from 'vitest';
import authReducer, {
  credentialsReceived,
  tokenRefreshed,
  userLoaded,
  tenantLoaded,
  authenticating,
  subscriptionLapsed,
  subscriptionRestored,
  loggedOut,
} from './authSlice';
import type { PublicUser, Tenant } from '@/types/api';

const user: PublicUser = {
  id: 'u1',
  tenantId: 't1',
  name: 'Owner',
  phone: '01700000000',
  role: 'owner',
};

const tenant: Tenant = { id: 't1', name: 'Acme', plan: 'gold', branchLimit: 5, userLimit: 10 };

const initial = authReducer(undefined, { type: '@@INIT' });

describe('authSlice', () => {
  it('starts idle and empty', () => {
    expect(initial).toEqual({
      accessToken: null,
      user: null,
      tenant: null,
      status: 'idle',
      subscriptionExpired: false,
    });
  });

  it('credentialsReceived stores token + user and marks authenticated', () => {
    const state = authReducer(initial, credentialsReceived({ accessToken: 'abc', user }));
    expect(state.accessToken).toBe('abc');
    expect(state.user).toEqual(user);
    expect(state.status).toBe('authenticated');
  });

  it('credentialsReceived without user keeps the existing user', () => {
    const withUser = authReducer(initial, userLoaded(user));
    const state = authReducer(withUser, credentialsReceived({ accessToken: 'new' }));
    expect(state.accessToken).toBe('new');
    expect(state.user).toEqual(user);
  });

  it('tokenRefreshed swaps only the token', () => {
    const start = authReducer(initial, credentialsReceived({ accessToken: 'old', user }));
    const state = authReducer(start, tokenRefreshed('rotated'));
    expect(state.accessToken).toBe('rotated');
    expect(state.user).toEqual(user);
    expect(state.status).toBe('authenticated');
  });

  it('tenantLoaded sets the tenant', () => {
    const state = authReducer(initial, tenantLoaded(tenant));
    expect(state.tenant).toEqual(tenant);
  });

  it('authenticating flips status', () => {
    expect(authReducer(initial, authenticating()).status).toBe('authenticating');
  });

  it('subscriptionLapsed / subscriptionRestored toggle the block flag', () => {
    const lapsed = authReducer(initial, subscriptionLapsed());
    expect(lapsed.subscriptionExpired).toBe(true);
    expect(authReducer(lapsed, subscriptionRestored()).subscriptionExpired).toBe(false);
  });

  it('loggedOut clears everything to unauthenticated', () => {
    const full = authReducer(
      authReducer(
        authReducer(initial, credentialsReceived({ accessToken: 'abc', user })),
        tenantLoaded(tenant),
      ),
      subscriptionLapsed(),
    );
    const state = authReducer(full, loggedOut());
    expect(state).toEqual({
      accessToken: null,
      user: null,
      tenant: null,
      status: 'unauthenticated',
      subscriptionExpired: false,
    });
  });
});
