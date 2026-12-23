import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ReceiptIcon, SearchIcon, Skeleton, buttonClasses, cn } from '@bk/ui';
import { money } from '@/shared/lib/money';
import { useDebounced } from '@/shared/lib/useDebounced';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Pagination } from '@/shared/ui/Pagination';
import { ordersApi } from '../api/ordersApi';
import { StatusBadge } from '../components/StatusBadge';
import { DELIVERY_LABELS, ORDER_STATUSES, STATUS_LABELS, orderDate } from '../model/status';
import type { OrderPage, OrderStatus } from '../model/types';

const PAGE_SIZE = 15;
const th = 'px-4 py-3 text-left text-xs font-bold tracking-[0.08em] text-cacao-suave uppercase whitespace-nowrap';
const td = 'px-4 py-3 align-middle';

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('pagina')) || 1);
  const statusParam = params.get('estado') as OrderStatus | null;
  const status = statusParam && ORDER_STATUSES.includes(statusParam) ? statusParam : '';
  const [searchInput, setSearchInput] = useState(params.get('q') ?? '');
  const search = useDebounced(searchInput);

  const [data, setData] = useState<OrderPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  function update(changes: Record<string, string | number | null>, resetPage = true) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) {
        if (v === null || v === '') next.delete(k);
        else next.set(k, String(v));
      }
      if (resetPage) next.delete('pagina');
      return next;
    });
  }

  useEffect(() => {
    if ((params.get('q') ?? '') !== search) update({ q: search });
  }, [search]); // solo cuando cambia la búsqueda

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    ordersApi
      .list({ status, search, page, pageSize: PAGE_SIZE })
      .then((res) => !cancelled && setData(res))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'No pudimos cargar los pedidos.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status, search, page, version]);

  const counts = data?.counts;
  const allCount = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : null;
  const tabs: Array<{ value: OrderStatus | ''; label: string; count: number | null }> = [
    { value: '', label: 'Todos', count: allCount },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s], count: counts?.[s] ?? null })),
  ];

  return (
    <>
      <PageHeader title="Pedidos" description="Los pedidos de la tienda con su voucher. Revisa el pago y avísale a la clienta por WhatsApp." />

      <div className="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Estado del pedido" className="flex w-max gap-2">
          {tabs.map((t) => (
            <button
              key={t.value || 'todos'}
              type="button"
              role="tab"
              aria-selected={status === t.value}
              onClick={() => update({ estado: t.value })}
              className={cn(
                'inline-flex min-h-10 items-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-semibold whitespace-nowrap transition-colors',
                status === t.value ? 'border-cacao bg-cacao text-crema' : 'border-linea bg-white hover:border-rosa-corazon',
              )}
            >
              {t.label}
              {t.count !== null && (
                <span className={cn('rounded-full px-1.5 text-xs', status === t.value ? 'bg-crema/20' : t.value === 'nuevo' && t.count > 0 ? 'bg-rosa text-white' : 'bg-rosa-niebla')}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <label className="relative mb-4 block max-w-md">
        <span className="sr-only">Buscar por código, nombre o celular</span>
        <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-cacao-suave" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Buscar por código, nombre o celular"
          className="h-11 w-full rounded-full border-[1.5px] border-linea bg-white pr-4 pl-11 text-[14.5px] placeholder:text-cacao-suave focus:border-rosa focus:outline-none"
        />
      </label>

      {error ? (
        <EmptyState
          icon={<ReceiptIcon size={26} />}
          title="No pudimos cargar los pedidos"
          text={error}
          action={
            <button type="button" onClick={() => setVersion((v) => v + 1)} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              Reintentar
            </button>
          }
        />
      ) : !loading && data?.total === 0 ? (
        <EmptyState
          icon={<ReceiptIcon size={26} />}
          title={search || status ? 'Sin resultados' : 'Aún no hay pedidos'}
          text={search || status ? 'Prueba con otra búsqueda o pestaña.' : 'Cuando una clienta compre desde la bolsa de la tienda, su pedido aparecerá aquí con el voucher.'}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Escritorio: tabla */}
          <div className="hidden overflow-hidden rounded-3xl border border-linea bg-white md:block">
            <table className="w-full border-collapse text-[14.5px]">
              <caption className="sr-only">Pedidos</caption>
              <thead className="border-b border-linea bg-crema">
                <tr>
                  <th scope="col" className={th}>Pedido</th>
                  <th scope="col" className={th}>Clienta</th>
                  <th scope="col" className={th}>Entrega</th>
                  <th scope="col" className={`${th} text-right`}>Total</th>
                  <th scope="col" className={th}>Estado</th>
                </tr>
              </thead>
              <tbody aria-busy={loading}>
                {loading
                  ? Array.from({ length: 6 }, (_, i) => (
                      <tr key={i} className="border-b border-linea last:border-0">
                        {['w-28', 'w-40', 'w-28', 'w-16', 'w-24'].map((w) => (
                          <td key={w + i} className={td}>
                            <Skeleton className={`h-3.5 ${w}`} />
                          </td>
                        ))}
                      </tr>
                    ))
                  : data?.items.map((o) => (
                      <tr key={o.code} className="relative border-b border-linea transition-colors last:border-0 hover:bg-crema">
                        <td className={td}>
                          <Link to={`/pedidos/${o.code}`} className="font-semibold tracking-[0.03em] after:absolute after:inset-0">
                            {o.code}
                          </Link>
                          <p className="text-xs text-cacao-suave">{orderDate(o.createdAt)}</p>
                        </td>
                        <td className={td}>
                          <p className="font-medium">{o.customerName}</p>
                          <p className="text-xs text-cacao-suave">{o.phone}</p>
                        </td>
                        <td className={td}>
                          <p>{DELIVERY_LABELS[o.deliveryType]}</p>
                          <p className="text-xs text-cacao-suave">{o.itemsCount === 1 ? '1 prenda' : `${o.itemsCount} prendas`}</p>
                        </td>
                        <td className={`${td} text-right font-semibold whitespace-nowrap`}>{money(o.total)}</td>
                        <td className={td}>
                          <StatusBadge status={o.status} />
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="flex flex-col gap-3 md:hidden" aria-busy={loading}>
            {loading
              ? Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className="rounded-3xl border border-linea bg-white p-4">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="mt-3 h-3.5 w-44" />
                  </li>
                ))
              : data?.items.map((o) => (
                  <li key={o.code}>
                    <Link to={`/pedidos/${o.code}`} className="flex flex-col gap-2 rounded-3xl border border-linea bg-white p-4 active:bg-crema">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold tracking-[0.03em]">{o.code}</span>
                        <StatusBadge status={o.status} />
                      </div>
                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{o.customerName}</p>
                          <p className="text-xs text-cacao-suave">
                            {orderDate(o.createdAt)} · {DELIVERY_LABELS[o.deliveryType]}
                          </p>
                        </div>
                        <span className="text-lg font-semibold whitespace-nowrap">{money(o.total)}</span>
                      </div>
                    </Link>
                  </li>
                ))}
          </ul>

          {data && data.total > 0 && (
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} noun="pedidos" onChange={(p) => update({ pagina: p === 1 ? null : p }, false)} />
          )}
        </div>
      )}
    </>
  );
}
