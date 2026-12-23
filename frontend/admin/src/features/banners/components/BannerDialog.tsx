import { useEffect, useState, type FormEvent } from 'react';
import { buttonClasses } from '@bk/ui';
import { Dialog } from '@/shared/ui/Dialog';
import { Field, Select, Switch, TextInput } from '@/shared/ui/form';
import { ImageUpload } from '@/shared/ui/ImageUpload';
import type { Banner, BannerInput } from '../model/types';
import { BannerPreview } from './BannerPreview';

const EMPTY: BannerInput = {
  tag: '',
  title: '',
  text: '',
  ctaLabel: 'Ver más',
  ctaHref: '/',
  imageUrl: '',
  imageAlt: '',
  imagePosition: 'center',
  active: true,
};

const POSITIONS = [
  { value: 'center', label: 'Centro' },
  { value: 'center 25%', label: 'Arriba' },
  { value: 'center 75%', label: 'Abajo' },
  { value: '30% center', label: 'Izquierda' },
  { value: '70% center', label: 'Derecha' },
];

export function validateBanner(b: BannerInput): string | null {
  if (!b.imageUrl) return 'Sube la foto del banner.';
  if (!b.tag.trim() || b.title.trim().length < 2) return 'Escribe la etiqueta y el título.';
  if (!b.ctaLabel.trim()) return 'Escribe el texto del botón.';
  if (!/^(\/(?![/\\])|https:\/\/)/.test(b.ctaHref.trim())) return 'El enlace debe empezar con / (página de la tienda) o https://';
  return null;
}

type Props = {
  banner: Banner | 'new' | null;
  onClose: () => void;
  onSave: (body: BannerInput) => Promise<void>;
};

export function BannerDialog({ banner, onClose, onSave }: Props) {
  const [form, setForm] = useState<BannerInput>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!banner) return;
    if (banner === 'new') {
      setForm(EMPTY);
    } else {
      const { id: _id, ...rest } = banner;
      setForm(rest);
    }
    setError(null);
  }, [banner]);

  const set = <K extends keyof BannerInput>(key: K, value: BannerInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const positionKnown = POSITIONS.some((p) => p.value === form.imagePosition);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = validateBanner(form);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ ...form, ctaHref: form.ctaHref.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={banner !== null} onClose={onClose} title={banner === 'new' ? 'Nuevo banner' : 'Editar banner'} width={760}>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div>
          <p className="mb-2 text-xs font-semibold tracking-[0.1em] text-cacao-suave uppercase">Vista previa</p>
          <BannerPreview banner={form} />
        </div>

        <div className="grid gap-5 md:grid-cols-[260px_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <ImageUpload value={form.imageUrl || null} onChange={(url) => set('imageUrl', url ?? '')} folder="banners" aspect="16 / 10" objectPosition={form.imagePosition} label="Foto del banner" />
            <Field label="Encuadre" hint="Qué parte de la foto se ve primero.">
              {(a) => (
                <Select {...a} value={form.imagePosition} onChange={(e) => set('imagePosition', e.target.value)}>
                  {!positionKnown && <option value={form.imagePosition}>Personalizado ({form.imagePosition})</option>}
                  {POSITIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Etiqueta">
                {(a) => <TextInput {...a} value={form.tag} onChange={(e) => set('tag', e.target.value)} placeholder="Nueva colección" maxLength={60} />}
              </Field>
              <Field label="Descripción de la foto" optional hint="Para lectores de pantalla.">
                {(a) => <TextInput {...a} value={form.imageAlt} onChange={(e) => set('imageAlt', e.target.value)} maxLength={160} />}
              </Field>
            </div>
            <Field label="Título">
              {(a) => <TextInput {...a} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Vestiditos para sus días más tiernos" maxLength={120} />}
            </Field>
            <Field label="Texto" optional>
              {(a) => <TextInput {...a} value={form.text} onChange={(e) => set('text', e.target.value)} maxLength={240} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Texto del botón">
                {(a) => <TextInput {...a} value={form.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} maxLength={40} />}
              </Field>
              <Field label="Enlace del botón" hint="P. ej. /categoria/bebe-0-3">
                {(a) => <TextInput {...a} value={form.ctaHref} onChange={(e) => set('ctaHref', e.target.value)} maxLength={300} />}
              </Field>
            </div>
            <Switch checked={form.active} onChange={(v) => set('active', v)} label="Visible en la tienda" />
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-rosa-niebla px-4 py-3 text-sm font-medium text-rosa-oscuro">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Cancelar
          </button>
          <button type="submit" disabled={saving} className={buttonClasses({ size: 'sm' })}>
            {saving ? 'Guardando…' : banner === 'new' ? 'Crear banner' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
