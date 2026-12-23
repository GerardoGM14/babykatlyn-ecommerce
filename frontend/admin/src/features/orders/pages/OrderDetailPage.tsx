import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, ExternalIcon, ReceiptIcon, Skeleton, WhatsAppIcon, buttonClasses } from '@bk/ui';
import { ProductThumb } from '@/features/products/components/ProductThumb';
import { ApiError } from '@/shared/api/apiError';
import { money } from '@/shared/lib/money';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, Select, TextArea } from '@/shared/ui/form';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { ordersApi } from '../api/ordersApi';
import { StatusBadge } from '../components/StatusBadge';
import { DELIVERY_LABELS, NEXT_STATUS, ORDER_STATUSES, STATUS_LABELS, customerWhatsapp, orderDate } from '../model/status';
import type { OrderDetail, OrderStatus } from '../model/types';

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl border border-linea bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="shrink-0 text-sm text-cacao-suave sm:w-28">{label}</dt>
      <dd className="min-w-0 text-[15px] break-words">{value}</dd>
    </div>
  );
}

export function OrderDetailPage() {
  const { code = '' } = useParams();
  const { toast } = useToast();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ordersApi
      .get(code)
      .then((o) => {
        if (cancelled) return;
        setOrder(o);
        setNote(o.adminNote ?? '');
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else toast({ title: 'No pudimos cargar el pedido', description: e instanceof Error ? e.message : undefined, tone: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [code, toast]);

  async function save(patch: { status?: OrderStatus; adminNote?: string }, message: string) {
    setSaving(true);
    try {
      const updated = await ordersApi.update(code, patch);
      setOrder(updated);
      setNote(updated.adminNote ?? '');
      toast({ title: message, description: `Pedido ${updated.code}` });
    } catch (e) {
      toast({ title: 'No se pudo guardar', description: e instanceof Error ? e.message : undefined, tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  if (notFound) {
    return (
      <EmptyState
        icon={<ReceiptIcon size={26} />}
        title="No encontramos ese pedido"
        text="Revisa el código o vuelve a la lista de pedidos."
        action={
          <Link to="/pedidos" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Ver pedidos
          </Link>
        }
      />
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-80 w-full rounded-3xl" />
          <Skeleton className="h-80 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  const next = NEXT_STATUS[order.status];
  const firstName = order.customerName.split(' ')[0];
  const message =
    order.status === 'pagado'
      ? `Hola ${firstName}, confirmamos el pago de tu pedido ${order.code} en Baby Katlyn. Ya lo estamos alistando 💕`
      : order.status === 'enviado'
        ? `Hola ${firstName}, tu pedido ${order.code} ya va en camino 🚚`
        : `Hola ${firstName}, te escribimos de Baby Katlyn por tu pedido ${order.code}.`;

  return (
    <>
      <Link to="/pedidos" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-rosa-oscuro hover:text-cacao">
        <ArrowLeftIcon size={16} /> Pedidos
      </Link>
      <PageHeader
        title={`Pedido ${order.code}`}
        description={`${orderDate(order.createdAt)} · ${DELIVERY_LABELS[order.deliveryType]}`}
        actions={
          <>
            <StatusBadge status={order.status} className="px-3 py-1.5 text-sm" />
            <a href={customerWhatsapp(order.phone, message)} target="_blank" rel="noopener" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              <WhatsAppIcon size={18} /> Escribirle
            </a>
            {next && (
              <button type="button" disabled={saving} onClick={() => void save({ status: next.status }, STATUS_LABELS[next.status])} className={buttonClasses({ size: 'sm' })}>
                {next.label}
              </button>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title={`Productos (${order.itemsCount})`}>
            <ul className="flex flex-col divide-y divide-linea">
              {order.items.map((i) => (
                <li key={`${i.productSlug}-${i.size}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <ProductThumb src={i.imageUrl} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{i.productName}</p>
                    <p className="text-sm text-cacao-suave">
                      {[i.code, i.size && `Talla ${i.size}`, `${i.quantity} × ${money(i.unitPrice)}`].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className="font-semibold whitespace-nowrap">{money(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-1.5 border-t border-linea pt-4 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-cacao-suave">Subtotal</dt>
                <dd>{money(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-cacao-suave">Envío</dt>
                <dd>{order.deliveryType === 'provincia' ? 'Paga en agencia' : order.shipping === 0 ? 'Gratis' : money(order.shipping)}</dd>
              </div>
              <div className="flex justify-between text-lg font-semibold">
                <dt>Total</dt>
                <dd>{money(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Clienta y entrega">
            <dl className="flex flex-col gap-3">
              <Row label="Nombre" value={order.customerName} />
              <Row label="Celular" value={<a href={`tel:${order.phone}`} className="underline underline-offset-4">{order.phone}</a>} />
              <Row label="DNI" value={order.document} />
              <Row label="Entrega" value={DELIVERY_LABELS[order.deliveryType]} />
              <Row label="Distrito" value={order.district} />
              <Row label="Dirección" value={order.address} />
              <Row label="Referencia" value={order.reference} />
              <Row label="Ciudad" value={order.city} />
              <Row label="Agencia" value={order.carrier} />
              <Row label="Nota" value={order.notes} />
            </dl>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card
            title="Voucher"
            action={
              order.hasVoucher && (
                <a href={ordersApi.voucherUrl(order.code)} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm font-semibold text-rosa-oscuro">
                  Ampliar <ExternalIcon size={14} />
                </a>
              )
            }
          >
            {order.hasVoucher ? (
              <a href={ordersApi.voucherUrl(order.code)} target="_blank" rel="noopener" className="block overflow-hidden rounded-2xl border border-linea bg-crema">
                <img src={ordersApi.voucherUrl(order.code)} alt={`Voucher del pedido ${order.code}`} className="max-h-[480px] w-full object-contain" />
              </a>
            ) : (
              <p className="text-sm text-cacao-suave">Este pedido no tiene voucher.</p>
            )}
          </Card>

          <Card title="Gestión">
            <div className="flex flex-col gap-4">
              <Field label="Estado">
                {(a) => (
                  <Select {...a} value={order.status} disabled={saving} onChange={(e) => void save({ status: e.target.value as OrderStatus }, 'Estado actualizado')}>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Nota interna" optional hint="Solo la ves tú (p. ej. número de operación de Yape).">
                {(a) => <TextArea {...a} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
              </Field>
              <button
                type="button"
                disabled={saving || note === (order.adminNote ?? '')}
                onClick={() => void save({ adminNote: note }, 'Nota guardada')}
                className={buttonClasses({ variant: 'outline', size: 'sm', className: 'self-start' })}
              >
                Guardar nota
              </button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
