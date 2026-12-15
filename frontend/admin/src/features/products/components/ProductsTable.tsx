import { EditIcon, EyeIcon, EyeOffIcon, Skeleton, StarIcon, TagIcon, TrashIcon, cn } from '@bk/ui';
import { money } from '@/shared/lib/money';
import type { AdminProduct } from '../model/types';
import { ProductThumb } from './ProductThumb';

const th = 'px-4 py-3 text-left text-xs font-bold tracking-[0.08em] text-cacao-suave uppercase whitespace-nowrap';
const td = 'px-4 py-3 align-middle';
const iconBtn = 'grid size-10 place-items-center rounded-full text-cacao-suave transition-colors hover:bg-rosa-niebla hover:text-cacao';

function StatusCell({ product }: { product: AdminProduct }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {product.status === 'activo' ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rosa-logo px-2.5 py-1 text-xs font-semibold text-rosa-oscuro">
          <span className="size-1.5 rounded-full bg-rosa" aria-hidden="true" /> Visible
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-osito px-2.5 py-1 text-xs font-semibold text-cacao-suave">
          <span className="size-1.5 rounded-full bg-cacao-suave" aria-hidden="true" /> Oculto
        </span>
      )}
      {product.exclusive && <span className="rounded-full bg-cacao px-2.5 py-1 text-xs font-semibold text-white">Exclusivo</span>}
    </div>
  );
}

function PriceCell({ product }: { product: AdminProduct }) {
  if (product.compareAt === null) return <span className="font-semibold">{money(product.price)}</span>;
  const percent = Math.max(1, Math.round((1 - product.price / product.compareAt) * 100));
  return (
    <span className="flex flex-col">
      <span className="flex items-center gap-1.5">
        <span className="font-semibold text-rosa">{money(product.price)}</span>
        <span className="rounded-md bg-rosa-niebla px-1.5 py-0.5 text-[11px] font-bold text-rosa-oscuro">-{percent}%</span>
      </span>
      <span className="text-xs text-cacao-suave line-through">
        <span className="sr-only">Antes </span>
        {money(product.compareAt)}
      </span>
    </span>
  );
}

function SizesCell({ sizes }: { sizes: string[] }) {
  if (sizes.length === 0) return <span className="text-cacao-suave">—</span>;
  const shown = sizes.slice(0, 2);
  return (
    <span className="flex flex-wrap gap-1">
      {shown.map((s) => (
        <span key={s} className="rounded-full border border-linea px-2 py-0.5 text-xs whitespace-nowrap">
          {s}
        </span>
      ))}
      {sizes.length > 2 && <span className="text-xs text-cacao-suave">+{sizes.length - 2}</span>}
    </span>
  );
}

type Props = {
  products: AdminProduct[];
  loading: boolean;
  pageSize: number;
  onToggleStatus: (p: AdminProduct) => void;
  onToggleExclusive: (p: AdminProduct) => void;
  onDiscount: (p: AdminProduct) => void;
  onEdit: (p: AdminProduct) => void;
  onDelete: (p: AdminProduct) => void;
};

export function ProductsTable({ products, loading, pageSize, onToggleStatus, onToggleExclusive, onDiscount, onEdit, onDelete }: Props) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-linea bg-white">
      <table className="w-full min-w-[900px] border-collapse text-[14.5px]">
        <caption className="sr-only">Productos de la tienda</caption>
        <thead className="border-b border-linea bg-crema">
          <tr>
            <th scope="col" className={th}>Producto</th>
            <th scope="col" className={th}>Categoría</th>
            <th scope="col" className={th}>Precio</th>
            <th scope="col" className={th}>Tallas</th>
            <th scope="col" className={th}>Estado</th>
            <th scope="col" className={`${th} text-right`}>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody aria-busy={loading}>
          {loading
            ? Array.from({ length: pageSize }, (_, i) => (
                <tr key={i} className="border-b border-linea last:border-0">
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-12 shrink-0 rounded-xl" />
                      <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-3.5 w-48" />
                        <Skeleton className="h-2.5 w-20" />
                      </div>
                    </div>
                  </td>
                  <td className={td}>
                    <div className="flex flex-col gap-2">
                      <Skeleton className="h-3.5 w-24" />
                      <Skeleton className="h-2.5 w-16" />
                    </div>
                  </td>
                  <td className={td}><Skeleton className="h-3.5 w-16" /></td>
                  <td className={td}><Skeleton className="h-5 w-24" /></td>
                  <td className={td}><Skeleton className="h-6 w-20" /></td>
                  <td className={td}>
                    <div className="flex justify-end gap-1">
                      {[0, 1, 2, 3].map((k) => (
                        <Skeleton key={k} className="size-9" />
                      ))}
                    </div>
                  </td>
                </tr>
              ))
            : products.map((p) => (
                <tr key={p.id} className="border-b border-linea transition-colors last:border-0 hover:bg-crema">
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <ProductThumb src={p.imageUrl} />
                      <div className="min-w-0">
                        <p className="max-w-[300px] truncate font-semibold">{p.name}</p>
                        <p className="text-xs text-cacao-suave">{p.code ?? 'Sin código'}</p>
                      </div>
                    </div>
                  </td>
                  <td className={td}>
                    <p className="whitespace-nowrap">{p.categoryName}</p>
                    <p className="text-xs text-cacao-suave">{p.subcategory ?? '—'}</p>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    <PriceCell product={p} />
                  </td>
                  <td className={td}>
                    <SizesCell sizes={p.sizes} />
                  </td>
                  <td className={td}>
                    <StatusCell product={p} />
                  </td>
                  <td className={td}>
                    <div className="flex justify-end gap-0.5">
                      <button
                        type="button"
                        className={cn(iconBtn, p.exclusive && 'text-rosa')}
                        onClick={() => onToggleExclusive(p)}
                        aria-pressed={p.exclusive}
                        aria-label={p.exclusive ? `Quitar exclusivo a ${p.name}` : `Marcar ${p.name} como exclusivo`}
                        title={p.exclusive ? 'Quitar exclusivo' : 'Marcar como exclusivo (venta por serie)'}
                      >
                        <StarIcon size={18} fill={p.exclusive ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        className={cn(iconBtn, p.compareAt !== null && 'text-rosa')}
                        onClick={() => onDiscount(p)}
                        aria-label={p.compareAt !== null ? `Cambiar la rebaja de ${p.name}` : `Rebajar el precio de ${p.name}`}
                        title={p.compareAt !== null ? 'Cambiar o quitar la rebaja' : 'Rebajar precio'}
                      >
                        <TagIcon size={18} />
                      </button>
                      <button
                        type="button"
                        className={iconBtn}
                        onClick={() => onToggleStatus(p)}
                        aria-label={p.status === 'activo' ? `Ocultar ${p.name} en la tienda` : `Mostrar ${p.name} en la tienda`}
                        title={p.status === 'activo' ? 'Ocultar en la tienda' : 'Mostrar en la tienda'}
                      >
                        {p.status === 'activo' ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                      </button>
                      <button type="button" className={iconBtn} onClick={() => onEdit(p)} aria-label={`Editar ${p.name}`} title="Editar">
                        <EditIcon size={18} />
                      </button>
                      <button
                        type="button"
                        className={cn(iconBtn, 'hover:text-rosa')}
                        onClick={() => onDelete(p)}
                        aria-label={`Eliminar ${p.name}`}
                        title="Eliminar"
                      >
                        <TrashIcon size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
