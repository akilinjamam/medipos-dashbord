import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/app/hooks';
import { useLogoutMutation } from '@/services/authApi';
import { api } from '@/services/api';
import { loggedOut } from './authSlice';

/**
 * Logout: revoke the refresh cookie server-side (best-effort), clear in-memory
 * auth, drop all cached queries, and return to /login.
 */
export function useLogout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [logout] = useLogoutMutation();

  return useCallback(async () => {
    try {
      await logout().unwrap();
    } catch {
      // Ignore — we clear local state regardless.
    }
    dispatch(loggedOut());
    dispatch(api.util.resetApiState());
    navigate('/login', { replace: true });
  }, [logout, dispatch, navigate]);
}
