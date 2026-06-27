import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PublicUser, Tenant } from '@/types/api';

/**
 * Auth state. The access token lives **in memory only** (never localStorage) —
 * the refresh token is an httpOnly cookie owned by the server. On a hard reload
 * the token is gone and the app silently re-acquires one via /auth/refresh
 * (see `useAuthBootstrap`).
 */
export type AuthStatus = 'idle' | 'authenticating' | 'authenticated' | 'unauthenticated';

interface AuthState {
  accessToken: string | null;
  user: PublicUser | null;
  tenant: Tenant | null;
  status: AuthStatus;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  tenant: null,
  status: 'idle',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Called after login and after a successful silent refresh + /me. */
    credentialsReceived(
      state,
      action: PayloadAction<{ accessToken: string; user?: PublicUser | null }>,
    ) {
      state.accessToken = action.payload.accessToken;
      if (action.payload.user !== undefined) state.user = action.payload.user;
      state.status = 'authenticated';
    },
    /** Only the token changed (token rotation on 401 retry). */
    tokenRefreshed(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
    },
    userLoaded(state, action: PayloadAction<PublicUser>) {
      state.user = action.payload;
      state.status = 'authenticated';
    },
    tenantLoaded(state, action: PayloadAction<Tenant | null>) {
      state.tenant = action.payload;
    },
    authenticating(state) {
      state.status = 'authenticating';
    },
    /** Refresh failed / logout — clear everything. */
    loggedOut(state) {
      state.accessToken = null;
      state.user = null;
      state.tenant = null;
      state.status = 'unauthenticated';
    },
  },
});

export const {
  credentialsReceived,
  tokenRefreshed,
  userLoaded,
  tenantLoaded,
  authenticating,
  loggedOut,
} = authSlice.actions;

export default authSlice.reducer;
