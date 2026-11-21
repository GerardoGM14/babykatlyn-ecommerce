import { BagIcon } from '@bk/ui';
import { bag } from '../model/bagStore';

/** Ícono de la bolsa en la cabecera con el contador. */
export function BagButton() {
  const count = bag.count(bag.useItems());
  const label = count === 1 ? 'Bolsa de compras, 1 producto' : `Bolsa de compras, ${count} productos`;

  return (
    <a
      href="/bolsa"
      aria-label={label}
      className="relative grid size-11 place-items-center rounded-full text-crema transition-colors hover:bg-crema/10"
    >
      <BagIcon size={21} />
      {count > 0 && (
        <span className="absolute top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rosa-corazon px-1.5 text-[11px] font-bold text-cacao">
          {count}
        </span>
      )}
    </a>
  );
}
