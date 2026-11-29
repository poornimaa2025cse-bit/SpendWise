import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services.js';
import { errorMessage, tokenStore, SESSION_EXPIRED } from '../api/client.js';
import { useToast } from './ToastContext.jsx';
import { formatMoney } from '../utils/format.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));
  const [loadError, setLoadError] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  const restore = useCallback(async () => {
    if (!tokenStore.get()) { setLoading(false); return; }
    setLoading(true);
    setLoadError('');
    try {
      setUser((await authApi.me()).user);
    } catch (error) {
      // A 401 clears the token (see api/client.js). Other errors can be retried.
      if (error.response?.status !== 401) setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restore();
    authApi.health().then((h) => setDemoMode(Boolean(h.demoMode))).catch(() => {});
  }, [restore]);

  useEffect(() => {
    const expired = () => {
      setUser(null);
      toast.error('Your session has ended. Please log in again.');
    };
    window.addEventListener(SESSION_EXPIRED, expired);
    return () => window.removeEventListener(SESSION_EXPIRED, expired);
  }, [toast]);

  const value = useMemo(() => {
    const start = ({ token, user: next }) => { tokenStore.set(token); setSignedOut(false); setUser(next); };
    return {
      user,
      loading,
      loadError,
      demoMode,
      signedOut,
      retry: restore,
      money: (amount, compact) => formatMoney(amount, user?.currency, compact),
      login: async (body) => start(await authApi.login(body)),
      register: async (body) => start(await authApi.register(body)),
      logout: () => { tokenStore.clear(); setSignedOut(true); setUser(null); setLoadError(''); },
      updateProfile: async (body) => setUser((await authApi.updateProfile(body)).user),
      changePassword: async (body) => start(await authApi.changePassword(body)),
    };
  }, [user, loading, loadError, demoMode, signedOut, restore]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
