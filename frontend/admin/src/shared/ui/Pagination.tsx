import { ChevronLeftIcon, ChevronRightIcon, cn } from '@bk/ui';

type Props = {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
  /** Nombre de lo que se lista, en plural: "productos". */
  noun?: string;
};

/** Números visibles: 1 … 4 5 6 … 12 */
export function pageItems(page: number, pages: number): Array<number | 'gap'> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const items: Array<number | 'gap'> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) items.push('gap');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < pages - 1) items.push('gap');
  items.push(pages);
  return items;
}

export function Pagination({ page, pageSize, total, onChange, noun = 'resultados' }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const arrow =
    'grid size-10 place-items-center rounded-full border border-linea bg-white text-cacao hover:bg-rosa-niebla disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white';

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-cacao-suave">
        Mostrando <strong className="font-semibold text-cacao">{from}–{to}</strong> de{' '}
        <strong className="font-semibold text-cacao">{total}</strong> {noun}
      </p>
      <div className="flex items-center gap-1.5">
        <button type="button" className={arrow} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Página anterior">
          <ChevronLeftIcon size={18} />
        </button>
        <ul className="hidden items-center gap-1 sm:flex">
          {pageItems(page, pages).map((item, i) =>
            item === 'gap' ? (
              <li key={`gap-${i}`} aria-hidden="true" className="px-1 text-cacao-suave">
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onChange(item)}
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Página ${item}`}
                  className={cn(
                    'grid size-10 place-items-center rounded-full text-sm font-semibold transition-colors',
                    item === page ? 'bg-cacao text-crema' : 'text-cacao hover:bg-rosa-niebla',
                  )}
                >
                  {item}
                </button>
              </li>
            ),
          )}
        </ul>
        <span className="px-2 text-sm font-semibold sm:hidden">
          {page} / {pages}
        </span>
        <button type="button" className={arrow} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Página siguiente">
          <ChevronRightIcon size={18} />
        </button>
      </div>
    </nav>
  );
}
