import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, BoxIcon, CheckIcon, FileSheetIcon, ImageIcon, ReceiptIcon, Skeleton } from '@bk/ui';
import { useSession } from '@/features/auth/hooks/SessionProvider';
import { ordersApi } from '@/features/orders/api/ordersApi';
import { productsApi } from '@/features/products/api/productsApi';
import { ProductThumb } from '@/features/products/components/ProductThumb';
import type { AdminProduct } from '@/features/products/model/types';
import { money } from '@/shared/lib/money';
import { PageHeader } from '@/shared/ui/PageHeader';

const today = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });

const shortcuts: Array<{ to: string; title: string; text: string; icon: ReactNode }> = [
  { to: '/pedidos', title: 'Pedidos', text: 'Vouchers recibidos y pedidos por alistar.', icon: <ReceiptIcon /> },
  { to: '/productos/nuevo', title: 'Nuevo producto', text: 'Foto, categoría, tallas por edad y precio.', icon: <BoxIcon /> },
  { to: '/importar', title: 'Importar desde Excel', text: 'Carga o actualiza muchos productos a la vez.', icon: <FileSheetIcon /> },
  { to: '/banners', title: 'Cambiar banners', text: 'Las imágenes del carrusel del inicio.', icon: <ImageIcon /> },
];

export function DashboardPage() {
  const { user } = useSession();
  const [noPhoto, setNoPhoto] = useState<{ items: AdminProduct[]; total: number } | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  useEffect(() => {
    productsApi
      .withoutPhoto(5)
      .then(setNoPhoto)
      .catch(() => setNoPhoto({ items: [], total: 0 }));
    ordersApi
      .list({ status: 'nuevo', search: '', page: 1, pageSize: 1 })
      .then((page) => setPending(page.counts.nuevo))
      .catch(() => setPending(null));
  }, []);

  return (
    <>
      <PageHeader title={`Hola, ${user?.name ?? ''}`} description={`Hoy es ${today.format(new Date())}. ¿Qué quieres hacer?`} />

      {pending !== null && pending > 0 && (
        <Link
          to="/pedidos?estado=nuevo"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cacao px-5 py-4 text-crema transition-colors hover:bg-rosa-oscuro"
        >
          <span className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-crema/15">
              <ReceiptIcon />
            </span>
            <span>
              <span className="block text-lg font-semibold">{pending === 1 ? '1 pedido por revisar' : `${pending} pedidos por revisar`}</span>
              <span className="block text-sm text-rosa-logo">Revisa el voucher y confirma el pago.</span>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            Ver pedidos <ArrowRightIcon size={16} />
          </span>
        </Link>
      )}

      <ul className="mb-8 grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
        {shortcuts.map((s) => (
          <li key={s.to}>
            <Link
              to={s.to}
              className="group flex h-full flex-col gap-3 rounded-3xl border border-linea bg-white p-5 transition-colors hover:border-rosa-corazon"
            >
              <span className="grid size-11 place-items-center rounded-full bg-rosa-niebla text-rosa">{s.icon}</span>
              <span className="text-[15.5px] font-semibold text-cacao">{s.title}</span>
              <span className="text-sm text-cacao-suave">{s.text}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-rosa-oscuro">
                Ir <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="sin-foto" className="rounded-3xl border border-linea bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linea px-5 py-4">
          <div>
            <h2 id="sin-foto" className="text-lg font-semibold">
              Productos sin foto
              {noPhoto && noPhoto.total > 0 && (
                <span className="ml-2 rounded-full bg-rosa-niebla px-2.5 py-0.5 align-middle text-sm font-semibold text-rosa-oscuro">
                  {noPhoto.total}
                </span>
              )}
            </h2>
            <p className="text-sm text-cacao-suave">En la tienda se muestran con “Foto pronto” hasta que subas la imagen.</p>
          </div>
          <Link to="/productos?estado=sin-foto" className="text-sm font-semibold text-rosa-oscuro hover:text-cacao">
            Ver todos
          </Link>
        </div>
        <ul aria-busy={noPhoto === null}>
          {noPhoto === null ? (
            Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex items-center gap-3 border-b border-linea px-5 py-3 last:border-0">
                <Skeleton className="size-11 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-52" />
                  <Skeleton className="h-2.5 w-24" />
                </div>
                <Skeleton className="h-4 w-14" />
              </li>
            ))
          ) : noPhoto.items.length === 0 ? (
            <li className="flex items-center gap-3 px-5 py-6 text-[15px] text-cacao-suave">
              <span className="grid size-9 place-items-center rounded-full bg-rosa-logo text-rosa-oscuro">
                <CheckIcon size={16} strokeWidth={2.4} />
              </span>
              Todos los productos tienen foto.
            </li>
          ) : (
            noPhoto.items.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-b border-linea px-5 py-3 last:border-0">
                <ProductThumb src={p.imageUrl} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-xs text-cacao-suave">
                    {p.categoryName} · {p.subcategory}
                  </p>
                </div>
                <span className="text-sm font-semibold">{money(p.price)}</span>
              </li>
            ))
          )}
        </ul>
      </section>
    </>
  );
}
