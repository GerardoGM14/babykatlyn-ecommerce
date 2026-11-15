import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useCrumbs } from '@/shared/ui/Breadcrumbs';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useSidebar } from './useSidebar';

export function AdminLayout() {
  const sidebar = useSidebar();
  const crumbs = useCrumbs();
  const current = crumbs.at(-1)?.label;

  useEffect(() => {
    document.title = current ? `${current} · Panel Baby Katlyn` : 'Panel · Baby Katlyn';
  }, [current]);

  return (
    <div className="flex min-h-screen">
      <Sidebar collapsed={sidebar.collapsed} mobileOpen={sidebar.mobileOpen} onCloseMobile={sidebar.closeMobile} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onToggle={sidebar.toggle} />
        <main id="contenido" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
