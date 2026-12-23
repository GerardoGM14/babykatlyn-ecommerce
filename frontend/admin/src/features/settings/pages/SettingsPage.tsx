import { useEffect, useState, type FormEvent } from 'react';
import { SettingsIcon, Skeleton, buttonClasses } from '@bk/ui';
import { useSession } from '@/features/auth/hooks/SessionProvider';
import { ApiError } from '@/shared/api/apiError';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ChipsInput, Field, FormSection, Switch, TextArea, TextInput, parseMoney } from '@/shared/ui/form';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { settingsApi } from '../api/settingsApi';
import { FaqEditor, TestimonialsEditor } from '../components/HomeContentEditors';
import type { StoreSettings } from '../model/types';

type Errors = Partial<Record<keyof StoreSettings, string>>;

function PasswordForm() {
  const { toast } = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (next.length < 10) return setError('La nueva contraseña debe tener al menos 10 caracteres.');
    if (next !== repeat) return setError('Las contraseñas nuevas no coinciden.');
    setSaving(true);
    setError(null);
    try {
      await settingsApi.changePassword(current, next);
      toast({ title: 'Contraseña cambiada', description: 'Cerramos tu sesión en los demás dispositivos.' });
      setCurrent('');
      setNext('');
      setRepeat('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <FormSection title="Tu contraseña" description="Al cambiarla se cierra tu sesión en otros dispositivos.">
        <Field label="Contraseña actual">
          {(a) => <TextInput {...a} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nueva contraseña" hint="Mínimo 10 caracteres.">
            {(a) => <TextInput {...a} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}
          </Field>
          <Field label="Repite la nueva">
            {(a) => <TextInput {...a} type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />}
          </Field>
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-rosa-oscuro">
            {error}
          </p>
        )}
        <button type="submit" disabled={saving || !current || !next} className={buttonClasses({ variant: 'outline', size: 'sm', className: 'self-start' })}>
          {saving ? 'Cambiando…' : 'Cambiar contraseña'}
        </button>
      </FormSection>
    </form>
  );
}

export function SettingsPage() {
  const { toast } = useToast();
  const { user } = useSession();
  const [form, setForm] = useState<StoreSettings | null>(null);
  const [fees, setFees] = useState({ free: '', lima: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function load() {
    setLoadError(null);
    settingsApi
      .get()
      .then((s) => {
        setForm(s);
        setFees({ free: String(s.freeShippingFrom), lima: String(s.limaDeliveryFee) });
      })
      .catch((e: unknown) => setLoadError(e instanceof Error ? e.message : 'No pudimos cargar la configuración.'));
  }

  useEffect(load, []);

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => {
    setForm((f) => (f ? { ...f, [key]: value } : f));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const free = parseMoney(fees.free);
    const lima = parseMoney(fees.lima);
    const found: Errors = {};
    if (free === null || free < 0) found.freeShippingFrom = 'Escribe un monto (0 si no hay envío gratis).';
    if (lima === null || lima < 0) found.limaDeliveryFee = 'Escribe un monto.';
    const digits = form.whatsappNumber.replace(/\D/g, '');
    if (digits && (digits.length < 8 || digits.length > 15)) found.whatsappNumber = 'Con código de país, p. ej. 51987654321.';
    if (form.testimonials.some((t) => !t.name.trim() || t.text.trim().length < 5)) found.testimonials = 'Cada opinión necesita nombre y un texto de al menos 5 letras.';
    if (form.faqs.some((f) => f.question.trim().length < 3 || f.answer.trim().length < 3)) found.faqs = 'Cada pregunta necesita pregunta y respuesta.';
    setErrors(found);
    if (Object.keys(found).length) {
      toast({ title: 'Revisa los datos marcados', description: Object.values(found)[0], tone: 'error' });
      return;
    }

    setSaving(true);
    try {
      const saved = await settingsApi.update({ ...form, freeShippingFrom: free ?? 0, limaDeliveryFee: lima ?? 0 });
      setForm(saved);
      toast({ title: 'Configuración guardada', description: 'La tienda ya muestra los datos nuevos.' });
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k.split('.')[0], v])) as Errors);
      }
      toast({ title: 'No se pudo guardar', description: err instanceof Error ? err.message : undefined, tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <EmptyState
        icon={<SettingsIcon size={26} />}
        title="No pudimos cargar la configuración"
        text={loadError}
        action={
          <button type="button" onClick={load} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Reintentar
          </button>
        }
      />
    );
  }

  const saveButton = (
    <button type="submit" form="configuracion" disabled={saving || !form} className={buttonClasses({ size: 'sm' })}>
      {saving ? 'Guardando…' : 'Guardar cambios'}
    </button>
  );

  return (
    <>
      <PageHeader title="Configuración" description="Los datos que ve la clienta en la tienda: contacto, tienda física, envíos y pagos." actions={<div className="hidden sm:block">{saveButton}</div>} />

      {!form ? (
        <div className="grid gap-5 lg:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((k) => (
            <Skeleton key={k} className="h-72 w-full rounded-3xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-5 pb-24 sm:pb-0">
          <form id="configuracion" onSubmit={submit} noValidate className="grid gap-5 lg:grid-cols-2">
            <FormSection title="Contacto y redes">
              <Field label="WhatsApp de la tienda" hint="Con código de país, sin + ni espacios: 51987654321." error={errors.whatsappNumber}>
                {(a) => <TextInput {...a} inputMode="tel" value={form.whatsappNumber} onChange={(e) => set('whatsappNumber', e.target.value)} placeholder="51987654321" />}
              </Field>
              <Field label="Instagram" optional error={errors.instagramUrl}>
                {(a) => <TextInput {...a} type="url" value={form.instagramUrl} onChange={(e) => set('instagramUrl', e.target.value)} placeholder="https://instagram.com/babykatlyn" />}
              </Field>
              <Field label="TikTok" optional error={errors.tiktokUrl}>
                {(a) => <TextInput {...a} type="url" value={form.tiktokUrl} onChange={(e) => set('tiktokUrl', e.target.value)} placeholder="https://tiktok.com/@babykatlyn" />}
              </Field>
              <Field label="Canal de WhatsApp (Comunidad VIP)" optional hint="En WhatsApp: tu canal → Compartir enlace. Aparece en el inicio de la tienda." error={errors.whatsappChannelUrl}>
                {(a) => <TextInput {...a} type="url" value={form.whatsappChannelUrl} onChange={(e) => set('whatsappChannelUrl', e.target.value)} placeholder="https://whatsapp.com/channel/…" />}
              </Field>
            </FormSection>

            <FormSection title="Tienda física" description="Se muestra en el mapa del inicio.">
              <Field label="Dirección" error={errors.address}>
                {(a) => <TextInput {...a} value={form.address} onChange={(e) => set('address', e.target.value)} maxLength={200} />}
              </Field>
              <Field label="Horario" error={errors.schedule}>
                {(a) => <TextInput {...a} value={form.schedule} onChange={(e) => set('schedule', e.target.value)} placeholder="Lun a Sáb, 10 a. m. a 8 p. m." maxLength={120} />}
              </Field>
              <Field label="Enlace de Google Maps" hint="En Google Maps: Compartir → Copiar vínculo." error={errors.mapsUrl}>
                {(a) => <TextInput {...a} type="url" value={form.mapsUrl} onChange={(e) => set('mapsUrl', e.target.value)} />}
              </Field>
              <Switch checked={form.pickupAvailable} onChange={(v) => set('pickupAvailable', v)} label="Recojo en tienda" description="Ofrecerlo como opción de entrega en el checkout." />
            </FormSection>

            <FormSection title="Envíos">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Envío gratis desde (S/)" hint="Solo suma ropa." error={errors.freeShippingFrom}>
                  {(a) => <TextInput {...a} inputMode="decimal" value={fees.free} onChange={(e) => setFees((f) => ({ ...f, free: e.target.value }))} />}
                </Field>
                <Field label="Delivery en Lima (S/)" error={errors.limaDeliveryFee}>
                  {(a) => <TextInput {...a} inputMode="decimal" value={fees.lima} onChange={(e) => setFees((f) => ({ ...f, lima: e.target.value }))} />}
                </Field>
              </div>
              <Field label="Agencias para provincia" hint="La clienta elige una en el checkout." error={errors.provinceCarriers}>
                {(a) => <ChipsInput {...a} values={form.provinceCarriers} onChange={(v) => set('provinceCarriers', v)} placeholder="Shalom" suggestions={['Shalom', 'Olva', 'Marvisur']} />}
              </Field>
              <Field label="Tiempo de envío a provincia" error={errors.provinceDeliveryTime}>
                {(a) => <TextInput {...a} value={form.provinceDeliveryTime} onChange={(e) => set('provinceDeliveryTime', e.target.value)} maxLength={60} />}
              </Field>
            </FormSection>

            <FormSection title="Pagos">
              <Field label="Medios de pago" hint="Texto corto, p. ej. Yape o transferencia bancaria." error={errors.paymentMethods}>
                {(a) => <TextInput {...a} value={form.paymentMethods} onChange={(e) => set('paymentMethods', e.target.value)} maxLength={120} />}
              </Field>
              <Field label="Datos para pagar" hint="Se muestran en el checkout: número de Yape, cuentas y titular." error={errors.paymentInstructions}>
                {(a) => (
                  <TextArea
                    {...a}
                    rows={5}
                    maxLength={1000}
                    value={form.paymentInstructions}
                    onChange={(e) => set('paymentInstructions', e.target.value)}
                    placeholder={'Yape: 987 654 321 (Katlyn …)\nBCP soles: 123-45678901-0-12\nCCI: 002-123-004567890123-45'}
                  />
                )}
              </Field>
              {!form.paymentInstructions.trim() && (
                <p className="rounded-2xl bg-rosa-niebla px-4 py-3 text-sm font-medium text-rosa-oscuro">Sin estos datos, las clientas no sabrán a dónde pagar en el checkout.</p>
              )}
            </FormSection>

            <FormSection title="Opiniones de clientas" description="Copia opiniones reales (de WhatsApp o Instagram). Sin opiniones, la sección no aparece en el inicio.">
              <TestimonialsEditor items={form.testimonials} onChange={(v) => set('testimonials', v)} />
            </FormSection>

            <FormSection title="Preguntas frecuentes" description="Se muestran en el inicio. Si no escribes ninguna, la tienda arma unas con tus datos de envío y pago.">
              <FaqEditor items={form.faqs} onChange={(v) => set('faqs', v)} />
            </FormSection>
          </form>

          <div className="grid gap-5 lg:grid-cols-2">
            <PasswordForm />
            <FormSection title="Tu cuenta">
              <dl className="flex flex-col gap-2 text-[15px]">
                <div className="flex gap-3">
                  <dt className="w-20 text-cacao-suave">Nombre</dt>
                  <dd>{user?.name}</dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-20 text-cacao-suave">Correo</dt>
                  <dd className="break-all">{user?.email}</dd>
                </div>
              </dl>
            </FormSection>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-end border-t border-linea bg-white/95 px-4 py-3 backdrop-blur sm:hidden">{saveButton}</div>
    </>
  );
}
