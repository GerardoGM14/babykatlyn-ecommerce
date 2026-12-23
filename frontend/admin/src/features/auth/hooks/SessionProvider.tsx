import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { UNAUTHORIZED_EVENT } from '@/shared/api/httpClient';
import { authApi } from '../api/authApi';
import type { AdminUser } from '../model/types';

type SessionApi = {
  user: AdminUser | null;
  /** true mientras se consulta al servidor si hay una sesión abierta (al cargar el panel). */
  checking: boolean;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => Promise<void>;
};

const SessionContext = createContext<SessionApi | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void authApi
      .current()
      .catch(() => null) // sin conexión: se muestra el login y el error aparece al intentar entrar
      .then((u) => !cancelled && setUser(u))
      .finally(() => !cancelled && setChecking(false));

    // Si la sesión vence mientras se usa el panel, cualquier 401 lleva de vuelta al login.
    const onUnauthorized = () => setUser(null);
    globalThis.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => {
      cancelled = true;
      globalThis.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const u = await authApi.login(email, password);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, checking, login, logout }), [user, checking, login, logout]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionApi {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return ctx;
}
