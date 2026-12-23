import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, PlusIcon, TrashIcon, buttonClasses } from '@bk/ui';
import { Dialog } from '@/shared/ui/Dialog';
import { Field, Switch, TextInput } from '@/shared/ui/form';
import type { AdminCategory, CategoryInput } from '../model/types';

type Row = { key: number; name: string; previousName: string | null; productCount: number };

type Props = {
  /** Categoría a editar; 'new' para crear; null cierra. */
  category: AdminCategory | 'new' | null;
  onClose: () => void;
  onSave: (body: CategoryInput) => Promise<void>;
};

let nextKey = 1;

export function CategoryDialog({ category, onClose, onSave }: Props) {
  const isNew = category === 'new';
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [isClothing, setIsClothing] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!category) return;
    const c = category === 'new' ? null : category;
    setName(c?.name ?? '');
    setShortName(c?.shortName ?? '');
    setAgeRange(c?.ageRange ?? '');
    setIsClothing(c?.isClothing ?? true);
    setRows((c?.subcategories ?? []).map((s) => ({ key: nextKey++, name: s.name, previousName: s.name, productCount: s.productCount })));
    setDraft('');
    setError(null);
  }, [category]);

  function addRow() {
    const value = draft.trim().replace(/\s+/g, ' ');
    if (!value) return;
    if (rows.some((r) => r.name.toLowerCase() === value.toLowerCase())) {
      setError(`«${value}» ya está en la lista.`);
      return;
    }
    setRows((r) => [...r, { key: nextKey++, name: value, previousName: null, productCount: 0 }]);
    setDraft('');
    setError(null);
  }

  function move(index: number, delta: number) {
    setRows((r) => {
      const next = [...r];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item!);
      return next;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || !shortName.trim()) {
      setError('Escribe el nombre y el nombre corto.');
      return;
    }
    if (rows.some((r) => !r.name.trim())) {
      setError('Hay una subcategoría sin nombre.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        shortName: shortName.trim(),
        ageRange: ageRange.trim() || null,
        isClothing,
        subcategories: rows.map((r) => ({ name: r.name.trim(), previousName: r.previousName })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  const iconBtn = 'grid size-10 shrink-0 place-items-center rounded-full text-cacao-suave hover:bg-rosa-niebla hover:text-cacao disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <Dialog open={category !== null} onClose={onClose} title={isNew ? 'Nueva categoría' : 'Editar categoría'} subtitle={isNew ? undefined : name} width={600}>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" hint="Título de la página de la categoría.">
            {(a) => <TextInput {...a} value={name} onChange={(e) => setName(e.target.value)} placeholder="Prendas de bebé 0–3 años" maxLength={120} />}
          </Field>
          <Field label="Nombre corto" hint="Para el menú de la tienda.">
            {(a) => <TextInput {...a} value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="Bebé 0–3 años" maxLength={60} />}
          </Field>
        </div>
        <Field label="Rango de edad" optional hint="Se muestra sobre la foto de cada prenda, p. ej. 0-3 años.">
          {(a) => <TextInput {...a} value={ageRange} onChange={(e) => setAgeRange(e.target.value)} maxLength={30} />}
        </Field>
        <Switch checked={isClothing} onChange={setIsClothing} label="Es ropa" description="Cuenta para el envío gratis." />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Subcategorías</legend>
          {rows.length === 0 && <p className="text-sm text-cacao-suave">Aún no tiene subcategorías.</p>}
          <ul className="flex flex-col gap-2">
            {rows.map((row, i) => (
              <li key={row.key} className="flex items-center gap-1.5">
                <TextInput
                  aria-label={`Subcategoría ${i + 1}`}
                  value={row.name}
                  maxLength={80}
                  onChange={(e) => setRows((r) => r.map((x) => (x.key === row.key ? { ...x, name: e.target.value } : x)))}
                  className="h-11"
                />
                <span className="hidden w-20 shrink-0 text-right text-xs text-cacao-suave sm:block">{row.productCount} prod.</span>
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Subir ${row.name}`}>
                  <ArrowLeftIcon size={16} className="rotate-90" />
                </button>
                <button type="button" className={iconBtn} disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Bajar ${row.name}`}>
                  <ArrowRightIcon size={16} className="rotate-90" />
                </button>
                <button
                  type="button"
                  className={iconBtn}
                  disabled={row.productCount > 0}
                  title={row.productCount > 0 ? 'Tiene productos: muévelos antes de quitarla' : 'Quitar'}
                  onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))}
                  aria-label={`Quitar ${row.name}`}
                >
                  <TrashIcon size={16} />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex gap-2">
            <TextInput
              aria-label="Nueva subcategoría"
              value={draft}
              maxLength={80}
              placeholder="Nueva subcategoría"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addRow();
                }
              }}
              className="h-11"
            />
            <button type="button" onClick={addRow} className={buttonClasses({ variant: 'outline', size: 'sm', className: 'shrink-0' })}>
              <PlusIcon size={16} /> Agregar
            </button>
          </div>
          <p className="text-[13px] text-cacao-suave">Si renombras una subcategoría, sus productos se mueven al nombre nuevo.</p>
        </fieldset>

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
            {saving ? 'Guardando…' : isNew ? 'Crear categoría' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
