import { useState } from 'react';
import { BagIcon, CheckIcon, WhatsAppIcon, cn } from '@bk/ui';
import { bag } from '@/features/bag/model/bagStore';
import { whatsappLink } from '@/shared/config';
import { money } from '@/shared/lib/money';
import type { Product } from '../model/types';

/** Isla de la ficha: elegir talla, agregar a la bolsa o pedir por WhatsApp. */
export function ProductBuyBox({ product, productUrl, whatsappNumber }: { product: Product; productUrl: string; whatsappNumber?: string }) {
  const single = product.sizes.length === 1 ? product.sizes[0]! : null;
  const [size, setSize] = useState<string | null>(single);
  const [added, setAdded] = useState(false);
  const [missingSize, setMissingSize] = useState(false);
  const needsSize = product.sizes.length > 0;

  function add() {
    if (needsSize && !size) {
      setMissingSize(true);
      return;
    }
    bag.add({
      productSlug: product.slug,
      name: product.name,
      size,
      unitPrice: product.price,
      imageUrl: product.imageUrl,
      isClothing: product.isClothing,
    });
    setAdded(true);
  }

  const message = [
    'Hola, quiero este producto:',
    `• ${product.name}${product.code ? ` (${product.code})` : ''}`,
    size ? `• Talla: ${size}` : null,
    `• Precio: ${money(product.price)}`,
    productUrl,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div className="flex flex-col gap-5">
      {needsSize && (
        <fieldset>
          <legend className="mb-2.5 flex items-center gap-3 text-[15px] font-semibold">
            Talla
            <span className="rounded-full bg-cacao px-3 py-1 text-xs font-semibold tracking-[0.06em] text-crema uppercase">Edad</span>
          </legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => {
                  setSize(s);
                  setMissingSize(false);
                  setAdded(false);
                }}
                className={cn(
                  'min-h-12 rounded-2xl border-[1.5px] px-3 text-[14.5px] font-medium transition-colors',
                  size === s ? 'border-cacao bg-cacao text-crema' : 'border-linea bg-white text-cacao hover:border-rosa-corazon',
                )}
              >
                {s}
              </button>
            ))}
          </div>
          {missingSize && (
            <p role="alert" className="mt-2 text-sm font-medium text-rosa-oscuro">
              Elige una talla para continuar.
            </p>
          )}
        </fieldset>
      )}

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={add}
          disabled={!product.inStock}
          className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full bg-rosa px-6 text-base font-semibold text-white transition-colors hover:bg-rosa-oscuro disabled:cursor-not-allowed disabled:bg-linea disabled:text-cacao-suave"
        >
          <BagIcon size={20} />
          {product.inStock ? 'Agregar a la bolsa' : 'Agotado'}
        </button>
        <a
          href={whatsappLink(message, whatsappNumber)}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-cacao px-6 text-[15px] font-semibold text-cacao transition-colors hover:bg-rosa-niebla"
        >
          <WhatsAppIcon size={19} />
          Pedir por WhatsApp
        </a>
      </div>

      {added && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-2xl bg-rosa-niebla px-4 py-3 text-sm font-medium">
          <span className="grid size-6 place-items-center rounded-full bg-rosa text-white">
            <CheckIcon size={13} strokeWidth={2.8} />
          </span>
          Agregado a tu bolsa.
          <a href="/bolsa" className="font-semibold text-rosa-oscuro underline underline-offset-4">
            Ver bolsa
          </a>
        </p>
      )}
    </div>
  );
}
