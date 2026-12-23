import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BoxIcon, FileSheetIcon, PlusIcon, buttonClasses } from '@bk/ui';
import { money } from '@/shared/lib/money';
import { useDebounced } from '@/shared/lib/useDebounced';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Pagination } from '@/shared/ui/Pagination';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { productsApi } from '../api/productsApi';
import { DiscountDialog } from '../components/DiscountDialog';
import { ProductsTable } from '../components/ProductsTable';
import { ProductsToolbar } from '../components/ProductsToolbar';
import { useProducts } from '../hooks/useProducts';
import type { AdminProduct, CategoryOption, StatusFilter } from '../model/types';

const PAGE_SIZE = 10;
const STATUSES: StatusFilter[] = ['todos', 'activos', 'ocultos', 'exclusivos', 'rebajados', 'sin-foto'];

export function ProductsPage() {
  const { toast } = useToast();
  // Filtros y página en la URL: se pueden compartir y sobreviven a recargar.
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('pagina')) || 1);
  const category = params.get('categoria') ?? '';
  const statusParam = params.get('estado') as StatusFilter | null;
  const status: StatusFilter = statusParam && STATUSES.includes(statusParam) ? statusParam : 'todos';

  const [searchInput, setSearchInput] = useState(params.get('q') ?? '');
  const search = useDebounced(searchInput);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [discounting, setDiscounting] = useState<AdminProduct | null>(null);

  const { data, loading, error, reload } = useProducts({ page, pageSize: PAGE_SIZE, search, category, status });

  useEffect(() => {
    productsApi
      .categories()
      .then(setCategories)
      .catch(() => toast({ title: 'No pudimos cargar las categorías', tone: 'error' }));
  }, [toast]);

  function update(changes: Record<string, string | number | null>, resetPage = true) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) {
        if (v === null || v === '' || v === 'todos') next.delete(k);
        else next.set(k, String(v));
      }
      if (resetPage) next.delete('pagina');
      return next;
    });
  }

  // La búsqueda va a la URL cuando el usuario deja de escribir.
  useEffect(() => {
    if ((params.get('q') ?? '') !== search) update({ q: search });
  }, [search]); // solo al cambiar la búsqueda, no cuando cambian otros filtros

  function showError(title: string, e: unknown) {
    toast({ title, description: e instanceof Error ? e.message : undefined, tone: 'error' });
  }

  async function toggleStatus(p: AdminProduct) {
    const next = p.status === 'activo' ? 'oculto' : 'activo';
    try {
      await productsApi.setStatus(p.id, next);
    } catch (e) {
      showError('No se pudo cambiar la visibilidad', e);
      return;
    }
    reload();
    toast({
      title: next === 'oculto' ? 'Producto oculto' : 'Producto visible',
      description: next === 'oculto' ? `${p.name} ya no aparece en la tienda.` : `${p.name} ya aparece en la tienda.`,
      tone: 'info',
    });
  }

  async function toggleExclusive(p: AdminProduct) {
    try {
      await productsApi.setExclusive(p.id, !p.exclusive);
    } catch (e) {
      showError('No se pudo cambiar el producto', e);
      return;
    }
    reload();
    toast({
      title: p.exclusive ? 'Ya no es exclusivo' : 'Marcado como exclusivo',
      description: p.exclusive ? p.name : `${p.name} se mostrará como venta por serie. Revisa su precio.`,
      tone: 'info',
    });
  }

  async function saveDiscount(p: AdminProduct, salePrice: number | null) {
    try {
      const updated = await productsApi.setSalePrice(p.id, salePrice);
      setDiscounting(null);
      reload();
      toast({
        title: salePrice === null ? 'Rebaja quitada' : 'Precio rebajado',
        description:
          salePrice === null
            ? `${p.name} vuelve a ${money(updated.price)}.`
            : `${p.name}: ${money(updated.price)} (antes ${money(updated.compareAt ?? updated.price)}).`,
      });
    } catch (e) {
      showError('No se pudo guardar la rebaja', e);
    }
  }

  async function remove(p: AdminProduct) {
    try {
      const removed = await productsApi.remove(p.id);
      reload();
      toast({
        title: 'Producto eliminado',
        description: removed.name,
        action: {
          label: 'Deshacer',
          onClick: async () => {
            try {
              await productsApi.restore(removed.id);
            } catch (e) {
              showError('No se pudo restaurar', e);
              return;
            }
            reload();
            toast({ title: 'Producto restaurado', description: removed.name });
          },
        },
      });
    } catch (e) {
      showError('No se pudo eliminar', e);
    }
  }

  const empty = !loading && data && data.total === 0;
  const filtered = Boolean(search || category || status !== 'todos');

  return (
    <>
      <PageHeader
        title="Productos"
        description="Catálogo importado de Canva. Marca los exclusivos (venta por serie), rebaja precios y completa las fotos que faltan."
        actions={
          <>
            <Link to="/importar" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              <FileSheetIcon size={18} /> Importar Excel
            </Link>
            <Link to="/productos/nuevo" className={buttonClasses({ size: 'sm' })}>
              <PlusIcon size={18} /> Nuevo producto
            </Link>
          </>
        }
      />

      <ProductsToolbar
        search={searchInput}
        onSearch={setSearchInput}
        category={category}
        categories={categories}
        onCategory={(v) => update({ categoria: v })}
        status={status}
        onStatus={(v) => update({ estado: v })}
      />

      {error ? (
        <EmptyState
          icon={<BoxIcon size={26} />}
          title="No pudimos cargar los productos"
          text={error}
          action={
            <button type="button" onClick={reload} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              Reintentar
            </button>
          }
        />
      ) : empty ? (
        <EmptyState
          icon={<BoxIcon size={26} />}
          title={filtered ? 'Sin resultados' : 'Aún no hay productos'}
          text={filtered ? 'Prueba con otra búsqueda o quita los filtros.' : 'Crea tu primer producto o impórtalos desde Excel.'}
          action={
            filtered ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setParams(new URLSearchParams());
                }}
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                Quitar filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <ProductsTable
            products={data?.items ?? []}
            loading={loading}
            pageSize={PAGE_SIZE}
            onToggleStatus={toggleStatus}
            onToggleExclusive={toggleExclusive}
            onDiscount={setDiscounting}
            onEdit={(p) => toast({ title: 'Edición en camino', description: `Pronto podrás editar ${p.name}.`, tone: 'info' })}
            onDelete={remove}
          />
          {data && data.total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={data.total}
              noun="productos"
              onChange={(p) => update({ pagina: p === 1 ? null : p }, false)}
            />
          )}
        </div>
      )}

      <DiscountDialog product={discounting} onClose={() => setDiscounting(null)} onSave={saveDiscount} />
    </>
  );
}
