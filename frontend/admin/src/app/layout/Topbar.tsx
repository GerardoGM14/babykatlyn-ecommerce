import { ExternalIcon, MenuIcon, SidebarIcon } from '@bk/ui';
import { config } from '@/shared/config';
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs';

/** Barra superior liviana: botón del menú, migas de pan y acceso a la tienda. Nada más. */
export function Topbar({ onToggle }: { onToggle: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-linea bg-crema px-4 sm:px-6">
      <button
        type="button"
        onClick={onToggle}
        aria-label="Mostrar u ocultar el menú"
        className="grid size-10 shrink-0 place-items-center rounded-full text-cacao hover:bg-rosa-niebla"
      >
        <span className="lg:hidden">
          <MenuIcon size={21} />
        </span>
        <span className="hidden lg:block">
          <SidebarIcon size={20} />
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <a
        href={config.storeUrl}
        target="_blank"
        rel="noopener"
        className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-linea bg-white px-3 text-sm font-semibold text-cacao hover:bg-rosa-niebla sm:px-4"
      >
        <ExternalIcon size={16} />
        <span className="hidden sm:inline">Ver tienda</span>
        <span className="sr-only sm:hidden">Ver tienda (se abre en otra pestaña)</span>
      </a>
    </header>
  );
}
