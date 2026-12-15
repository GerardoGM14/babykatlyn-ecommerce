import { useEffect, useId, useRef, useState } from 'react';
import { CloseIcon, buttonClasses, cn } from '@bk/ui';
import { money } from '@/shared/lib/money';
import type { AdminProduct } from '../model/types';

const QUICK_PERCENTS = [10, 20, 30, 50];

type Props = {
  /** Producto a rebajar; null cierra el diálogo. */
  product: AdminProduct | null;
  onClose: () => void;
  /** salePrice null = quitar la rebaja. */
  onSave: (product: AdminProduct, salePrice: number | null) => Promise<void>;
};

/** Rebajar el precio de un producto: la tienda muestra el precio nuevo, el anterior tachado y el -%. */
export function DiscountDialog({ product, onClose, onSave }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const inputId = useId();
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  // El precio original es el tachado si ya está rebajado; si no, el precio actual.
  const original = product ? (product.compareAt ?? product.price) : 0;
  const salePrice = Number(value.replace(',', '.'));
  const valid = value.trim() !== '' && salePrice > 0 && salePrice < original;
  const percent = valid ? Math.max(1, Math.round((1 - salePrice / original) * 100)) : null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (product) {
      setValue(product.compareAt !== null ? product.price.toFixed(2) : '');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  async function save(price: number | null) {
    if (!product) return;
    setSaving(true);
    try {
      await onSave(product, price);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-3xl border border-linea bg-white p-0 text-cacao backdrop:bg-cacao/40"
    >
      {product && (
        <form
          method="dialog"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) void save(salePrice);
          }}
          className="flex flex-col gap-5 p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-xl font-semibold">
                Rebajar precio
              </h2>
              <p className="truncate text-sm text-cacao-suave">{product.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-rosa-niebla"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <p className="text-sm">
            Precio original: <strong className="font-semibold">{money(original)}</strong>
          </p>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Descuento rápido</legend>
            <div className="flex flex-wrap gap-2">
              {QUICK_PERCENTS.map((p) => {
                const price = Math.round(original * (1 - p / 100) * 100) / 100;
                const active = valid && Math.abs(salePrice - price) < 0.005;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setValue(price.toFixed(2))}
                    aria-pressed={active}
                    className={cn(
                      'min-h-10 rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors',
                      active ? 'border-rosa bg-rosa text-white' : 'border-linea hover:border-rosa hover:text-rosa-oscuro',
                    )}
                  >
                    -{p}%
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className="text-sm font-semibold">
              Precio rebajado (S/)
            </label>
            <input
              id={inputId}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={`Menos de ${original.toFixed(2)}`}
              aria-invalid={value.trim() !== '' && !valid}
              className="h-12 rounded-2xl border-[1.5px] border-linea px-4 text-base focus:border-rosa focus:outline-none aria-[invalid=true]:border-rosa-oscuro"
            />
            {value.trim() !== '' && !valid && (
              <p className="text-sm text-rosa-oscuro">Debe ser mayor que 0 y menor que {money(original)}.</p>
            )}
          </div>

          <div className="rounded-2xl bg-crema px-4 py-3">
            <p className="mb-1 text-xs font-semibold tracking-[0.1em] text-cacao-suave uppercase">Así se verá en la tienda</p>
            {valid ? (
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg font-semibold text-rosa">{money(salePrice)}</span>
                <span className="rounded-md bg-rosa-niebla px-1.5 py-0.5 text-xs font-bold text-rosa-oscuro">-{percent}%</span>
                <span className="text-sm text-cacao-suave line-through">{money(original)}</span>
              </p>
            ) : (
              <p className="text-lg font-semibold">{money(original)}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {product.compareAt !== null ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void save(null)}
                className={buttonClasses({ variant: 'ghost', size: 'sm' })}
              >
                Quitar rebaja
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                Cancelar
              </button>
              <button type="submit" disabled={!valid || saving} className={buttonClasses({ size: 'sm' })}>
                {saving ? 'Guardando…' : 'Guardar rebaja'}
              </button>
            </div>
          </div>
        </form>
      )}
    </dialog>
  );
}
