import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BagIcon, CameraIcon, CheckIcon, CloseIcon, LockIcon, RetryIcon, cn } from '@bk/ui';
import { bag, MAX_QUANTITY, type BagItem } from '@/features/bag/model/bagStore';
import { money, shortMoney } from '@/shared/lib/money';
import { placeOrder } from '../api/ordersApi';
import {
  EMPTY_CUSTOMER,
  missingForFreeShipping,
  orderPayload,
  shippingFor,
  subtotal,
  validateCustomer,
  type CheckoutSettings,
  type CustomerErrors,
  type CustomerForm,
  type DeliveryType,
} from '../model/checkout';

type Step = 'bolsa' | 'datos' | 'pago';

const input =
  'h-12 w-full rounded-2xl border-[1.5px] border-linea bg-white px-4 text-[15px] text-cacao placeholder:text-cacao-suave/70 focus:border-rosa focus:outline-none aria-[invalid=true]:border-rosa-oscuro';

function Field({ label, error, optional, children }: { label: string; error?: string; optional?: boolean; children: (a: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="ml-1 font-normal text-cacao-suave">(opcional)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-e` : undefined })}
      {error && (
        <p id={`${id}-e`} className="text-[13px] font-medium text-rosa-oscuro">
          {error}
        </p>
      )}
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const steps: Array<{ key: Step; label: string }> = [
    { key: 'bolsa', label: 'Bolsa' },
    { key: 'datos', label: 'Entrega' },
    { key: 'pago', label: 'Pago' },
  ];
  const current = steps.findIndex((s) => s.key === step);
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm font-semibold" aria-label="Pasos de la compra">
      {steps.map((s, i) => (
        <li key={s.key} className="flex items-center gap-2" aria-current={i === current ? 'step' : undefined}>
          <span className={cn('grid size-8 place-items-center rounded-full', i < current ? 'bg-rosa text-white' : i === current ? 'bg-cacao text-crema' : 'bg-osito text-cacao-suave')}>
            {i < current ? <CheckIcon size={14} strokeWidth={2.6} /> : i + 1}
          </span>
          <span className={i === current ? 'text-cacao' : 'text-cacao-suave'}>{s.label}</span>
          {i < steps.length - 1 && <span aria-hidden="true" className="mx-1 h-px w-6 bg-linea sm:w-10" />}
        </li>
      ))}
    </ol>
  );
}

function ItemRow({ item }: { item: BagItem }) {
  return (
    <li className="flex gap-3 py-4 first:pt-0 last:pb-0">
      <a href={`/producto/${item.productSlug}`} className="shrink-0">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" width="84" height="84" className="size-[84px] rounded-2xl bg-rosa-logo object-cover" />
        ) : (
          <span className="grid size-[84px] place-items-center rounded-2xl bg-rosa-niebla text-rosa">
            <CameraIcon size={24} />
          </span>
        )}
      </a>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <a href={`/producto/${item.productSlug}`} className="font-semibold hover:text-rosa-oscuro">
            {item.name}
          </a>
          <button type="button" onClick={() => bag.remove(item)} aria-label={`Quitar ${item.name}`} className="-mt-1.5 -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-cacao-suave hover:bg-rosa-niebla">
            <CloseIcon size={16} />
          </button>
        </div>
        {item.size && <p className="text-sm text-cacao-suave">Talla: {item.size}</p>}
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-full border-[1.5px] border-linea">
            <button type="button" onClick={() => bag.setQuantity(item, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Quitar uno" className="grid size-10 place-items-center rounded-full text-lg disabled:opacity-30">
              −
            </button>
            <span className="w-7 text-center text-[15px] font-semibold" aria-live="polite">
              {item.quantity}
            </span>
            <button type="button" onClick={() => bag.setQuantity(item, item.quantity + 1)} disabled={item.quantity >= MAX_QUANTITY} aria-label="Agregar uno" className="grid size-10 place-items-center rounded-full text-lg disabled:opacity-30">
              +
            </button>
          </div>
          <span className="font-semibold">{money(item.unitPrice * item.quantity)}</span>
        </div>
      </div>
    </li>
  );
}

function Summary({ items, delivery, settings, children }: { items: BagItem[]; delivery: DeliveryType | null; settings: CheckoutSettings; children?: ReactNode }) {
  const sub = subtotal(items);
  const shipping = delivery ? shippingFor(items, delivery, settings) : null;
  const missing = missingForFreeShipping(items, settings);
  return (
    <aside className="flex flex-col gap-4 rounded-3xl border border-linea bg-white p-5 lg:sticky lg:top-36">
      <h2 className="text-lg font-semibold">Resumen</h2>
      <dl className="flex flex-col gap-2 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-cacao-suave">Productos ({bag.count(items)})</dt>
          <dd>{money(sub)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-cacao-suave">Envío</dt>
          <dd className="text-right">
            {delivery === null ? 'Se calcula en el siguiente paso' : delivery === 'provincia' ? 'Pagas en la agencia' : shipping === 0 ? 'Gratis' : money(shipping ?? 0)}
          </dd>
        </div>
        <div className="flex justify-between border-t border-linea pt-3 text-lg font-semibold">
          <dt>Total</dt>
          <dd>{money(sub + (shipping ?? 0))}</dd>
        </div>
      </dl>
      {missing > 0 && (delivery === null || delivery === 'lima') && (
        <p className="rounded-2xl bg-rosa-niebla px-4 py-3 text-sm">
          Te faltan <strong className="font-semibold">{shortMoney(missing)}</strong> en ropa para el envío gratis en Lima.
        </p>
      )}
      {children}
      <p className="flex items-center gap-2 text-xs text-cacao-suave">
        <LockIcon size={14} /> Confirmamos el precio y el stock al recibir tu pedido.
      </p>
    </aside>
  );
}

function DeliveryOption({ value, current, onChange, title, text }: { value: DeliveryType; current: DeliveryType; onChange: (v: DeliveryType) => void; title: string; text: string }) {
  const id = useId();
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border-[1.5px] p-4 transition-colors', current === value ? 'border-cacao bg-crema' : 'border-linea bg-white hover:border-rosa-corazon')}>
      <input id={id} type="radio" name="entrega" value={value} checked={current === value} onChange={() => onChange(value)} aria-describedby={`${id}-texto`} className="mt-1 size-4 accent-rosa" />
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer font-semibold">
          {title}
        </label>
        <p id={`${id}-texto`} className="text-sm text-cacao-suave">
          {text}
        </p>
      </div>
    </div>
  );
}

/** Isla de /bolsa: revisar la bolsa, datos de entrega, pago con voucher y envío del pedido. */
export function BagCheckout({ settings }: { settings: CheckoutSettings }) {
  const items = bag.useItems();
  const [step, setStep] = useState<Step>('bolsa');
  const [form, setForm] = useState<CustomerForm>({ ...EMPTY_CUSTOMER, carrier: settings.provinceCarriers[0] ?? '' });
  const [errors, setErrors] = useState<CustomerErrors>({});
  const [voucher, setVoucher] = useState<File | null>(null);
  const [voucherPreview, setVoucherPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!voucher) return setVoucherPreview(null);
    const url = URL.createObjectURL(voucher);
    setVoucherPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [voucher]);

  function go(next: Step) {
    setStep(next);
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const set = <K extends keyof CustomerForm>(key: K, value: CustomerForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function toPayment(e: FormEvent) {
    e.preventDefault();
    const found = validateCustomer(form, settings);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('#datos-entrega [aria-invalid="true"]')?.focus());
      return;
    }
    go('pago');
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!voucher) {
      setSendError('Sube la captura de tu pago para enviar el pedido.');
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      const order = await placeOrder(orderPayload(form, items), voucher);
      bag.clear();
      window.location.assign(`/pedido/${order.code}`);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'No pudimos registrar tu pedido.');
      setSending(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-4xl bg-rosa-niebla px-6 py-16 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-white text-rosa">
          <BagIcon size={28} />
        </span>
        <h2 className="text-xl font-semibold">Tu bolsa está vacía</h2>
        <p className="max-w-sm text-cacao-suave">Elige tus prendas favoritas y agrégalas a la bolsa con su talla.</p>
        <a href="/categoria/bebe-0-3" className="mt-2 inline-flex min-h-[50px] items-center rounded-full bg-rosa px-6 font-semibold text-white hover:bg-rosa-oscuro">
          Ver productos
        </a>
      </div>
    );
  }

  const delivery = step === 'bolsa' ? null : form.deliveryType;
  const total = subtotal(items) + shippingFor(items, form.deliveryType, settings);

  return (
    <div ref={top} className="scroll-mt-36">
      <Steps step={step} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          {step === 'bolsa' && (
            <section className="rounded-3xl border border-linea bg-white p-5" aria-label="Productos en tu bolsa">
              <ul className="divide-y divide-linea">
                {items.map((item) => (
                  <ItemRow key={`${item.productSlug}-${item.size}`} item={item} />
                ))}
              </ul>
            </section>
          )}

          {step === 'datos' && (
            <form id="datos-entrega" onSubmit={toPayment} noValidate className="flex flex-col gap-5 rounded-3xl border border-linea bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Tus datos</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre y apellido" error={errors.customerName}>
                  {(a) => <input {...a} className={input} autoComplete="name" value={form.customerName} onChange={(e) => set('customerName', e.target.value)} maxLength={120} />}
                </Field>
                <Field label="Celular (WhatsApp)" error={errors.phone}>
                  {(a) => <input {...a} className={input} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="987 654 321" maxLength={20} />}
                </Field>
              </div>

              <fieldset className="flex flex-col gap-2.5">
                <legend className="mb-1 text-lg font-semibold">Entrega</legend>
                <DeliveryOption value="lima" current={form.deliveryType} onChange={(v) => set('deliveryType', v)} title="Delivery en Lima" text={`Tarifa plana ${shortMoney(settings.limaDeliveryFee)}${settings.freeShippingFrom > 0 ? `, gratis desde ${shortMoney(settings.freeShippingFrom)} en ropa` : ''}.`} />
                <DeliveryOption value="provincia" current={form.deliveryType} onChange={(v) => set('deliveryType', v)} title="Envío a provincia" text={`Por ${settings.provinceCarriers.join(' u ')} · ${settings.provinceDeliveryTime}. El envío lo pagas al recoger en la agencia.`} />
                {settings.pickupAvailable && <DeliveryOption value="recojo" current={form.deliveryType} onChange={(v) => set('deliveryType', v)} title="Recojo en tienda" text={settings.address && !settings.address.startsWith('[') ? settings.address : 'Te escribimos para coordinar.'} />}
                {errors.deliveryType && <p className="text-[13px] font-medium text-rosa-oscuro">{errors.deliveryType}</p>}
              </fieldset>

              {form.deliveryType === 'lima' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Distrito" error={errors.district}>
                    {(a) => <input {...a} className={input} value={form.district} onChange={(e) => set('district', e.target.value)} placeholder="Miraflores" maxLength={80} />}
                  </Field>
                  <Field label="Dirección" error={errors.address}>
                    {(a) => <input {...a} className={input} autoComplete="street-address" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Av. Larco 123, dpto. 401" maxLength={240} />}
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Referencia" optional>
                      {(a) => <input {...a} className={input} value={form.reference} onChange={(e) => set('reference', e.target.value)} placeholder="Frente al parque" maxLength={240} />}
                    </Field>
                  </div>
                </div>
              )}

              {form.deliveryType === 'provincia' && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Ciudad" error={errors.city}>
                    {(a) => <input {...a} className={input} value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Arequipa" maxLength={80} />}
                  </Field>
                  <Field label="Agencia" error={errors.carrier}>
                    {(a) => (
                      <select {...a} className={`${input} pr-10`} value={form.carrier} onChange={(e) => set('carrier', e.target.value)}>
                        {settings.provinceCarriers.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Field label="DNI" error={errors.document}>
                    {(a) => <input {...a} className={input} inputMode="numeric" value={form.document} onChange={(e) => set('document', e.target.value.replace(/\D/g, ''))} maxLength={12} />}
                  </Field>
                </div>
              )}

              <Field label="Nota para la tienda" optional>
                {(a) => <textarea {...a} rows={3} className={`${input} h-auto py-3`} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Es para regalo, horario de entrega…" maxLength={500} />}
              </Field>
            </form>
          )}

          {step === 'pago' && (
            <form id="pago" onSubmit={send} noValidate className="flex flex-col gap-5 rounded-3xl border border-linea bg-white p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Paga {money(total)}</h2>
                <p className="text-sm text-cacao-suave">Por {settings.paymentMethods}. Luego sube la captura del pago.</p>
              </div>
              {settings.paymentInstructions.trim() ? (
                <pre className="rounded-2xl bg-osito px-4 py-4 font-sans text-[15px] leading-relaxed whitespace-pre-wrap">{settings.paymentInstructions}</pre>
              ) : (
                <p className="rounded-2xl bg-osito px-4 py-4 text-[15px]">Te enviaremos los datos de pago por WhatsApp. Si ya pagaste, sube aquí la captura.</p>
              )}

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold">Captura del pago (voucher)</span>
                <label className={cn('relative flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl border-[1.5px] border-dashed p-4 text-center', voucher ? 'border-rosa bg-white' : 'border-rosa-corazon bg-rosa-niebla')}>
                  {voucherPreview ? (
                    <img src={voucherPreview} alt="Vista previa del voucher" className="max-h-72 rounded-2xl object-contain" />
                  ) : (
                    <>
                      <CameraIcon size={28} className="text-rosa" />
                      <span className="font-semibold text-rosa-oscuro">Toca para subir tu captura</span>
                      <span className="text-xs text-cacao-suave">JPG, PNG o WebP · hasta 10 MB</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      setVoucher(e.target.files?.[0] ?? null);
                      setSendError(null);
                    }}
                  />
                </label>
                {voucher && <p className="text-sm text-cacao-suave">{voucher.name} · toca la imagen para cambiarla</p>}
              </div>

              {sendError && (
                <p role="alert" className="rounded-2xl bg-rosa-niebla px-4 py-3 text-sm font-medium text-rosa-oscuro">
                  {sendError}
                </p>
              )}
            </form>
          )}
        </div>

        <Summary items={items} delivery={delivery} settings={settings}>
          {step === 'bolsa' && (
            <button type="button" onClick={() => go('datos')} className="inline-flex min-h-[54px] items-center justify-center rounded-full bg-rosa px-6 text-base font-semibold text-white hover:bg-rosa-oscuro">
              Continuar con la entrega
            </button>
          )}
          {step === 'datos' && (
            <div className="flex flex-col gap-2">
              <button type="submit" form="datos-entrega" className="inline-flex min-h-[54px] items-center justify-center rounded-full bg-rosa px-6 text-base font-semibold text-white hover:bg-rosa-oscuro">
                Continuar al pago
              </button>
              <button type="button" onClick={() => go('bolsa')} className="min-h-11 text-sm font-semibold text-rosa-oscuro">
                Volver a la bolsa
              </button>
            </div>
          )}
          {step === 'pago' && (
            <div className="flex flex-col gap-2">
              <button type="submit" form="pago" disabled={sending} className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full bg-rosa px-6 text-base font-semibold text-white hover:bg-rosa-oscuro disabled:opacity-60">
                {sending && <RetryIcon size={18} className="animate-spin" />}
                {sending ? 'Enviando…' : 'Enviar pedido'}
              </button>
              <button type="button" disabled={sending} onClick={() => go('datos')} className="min-h-11 text-sm font-semibold text-rosa-oscuro">
                Volver a la entrega
              </button>
            </div>
          )}
        </Summary>
      </div>
    </div>
  );
}
