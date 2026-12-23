import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { RetryIcon } from '@bk/ui';
import { useSession } from '../hooks/SessionProvider';

/** Protege el panel: sin sesión, al login (y vuelve a donde estaba al entrar). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, checking } = useSession();
  const location = useLocation();
  if (checking) return <SessionCheck />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

export function SessionCheck() {
  return (
    <main className="grid min-h-screen place-items-center text-cacao-suave" aria-busy="true">
      <RetryIcon size={28} className="animate-spin" />
      <span className="sr-only">Cargando el panel…</span>
    </main>
  );
}
