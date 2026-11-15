import { Link, useMatches } from 'react-router-dom';
import { ChevronRightIcon } from '@bk/ui';

/** Cada ruta declara `handle: { crumb: 'Productos' }` y aquí se arma la miga. */
export type RouteHandle = { crumb?: string };

export function useCrumbs() {
  return useMatches()
    .filter((m) => (m.handle as RouteHandle | undefined)?.crumb)
    .map((m) => ({ label: (m.handle as RouteHandle).crumb!, to: m.pathname }));
}

export function Breadcrumbs() {
  const crumbs = useCrumbs();
  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Ruta de navegación" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.to + c.label} className={last ? 'min-w-0' : 'hidden shrink-0 items-center gap-1.5 sm:flex'}>
              {last ? (
                <span aria-current="page" className="block truncate font-semibold text-cacao">
                  {c.label}
                </span>
              ) : (
                <>
                  <Link to={c.to} className="text-cacao-suave hover:text-rosa-oscuro">
                    {c.label}
                  </Link>
                  <ChevronRightIcon size={14} className="text-rosa-corazon" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
