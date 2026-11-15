import { useCallback, useEffect, useState } from 'react';

const KEY = 'bk-admin:sidebar-collapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Escritorio: el sidebar se colapsa a solo íconos (se recuerda la preferencia).
 * Celular/tablet: el sidebar es un panel que se abre encima del contenido.
 */
export function useSidebar() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, collapsed ? '1' : '0');
    } catch {
      /* ignorar */
    }
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const toggle = useCallback(() => {
    if (window.matchMedia('(min-width: 1024px)').matches) setCollapsed((c) => !c);
    else setMobileOpen((o) => !o);
  }, []);

  return { collapsed, mobileOpen, toggle, closeMobile: () => setMobileOpen(false) };
}
