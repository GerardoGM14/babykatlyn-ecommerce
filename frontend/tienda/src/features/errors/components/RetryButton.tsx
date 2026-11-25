import { useState } from 'react';
import { RetryIcon, cn } from '@bk/ui';

/** Isla: vuelve a cargar la página. Muestra el giro mientras recarga. */
export function RetryButton() {
  const [retrying, setRetrying] = useState(false);

  return (
    <button
      type="button"
      disabled={retrying}
      onClick={() => {
        setRetrying(true);
        window.location.reload();
      }}
      className="inline-flex min-h-[52px] items-center gap-3.5 rounded-full bg-rosa py-1.5 pr-1.5 pl-6 text-[15px] font-semibold text-white transition-colors hover:bg-rosa-oscuro disabled:cursor-progress"
    >
      <span aria-live="polite">{retrying ? 'Reintentando…' : 'Reintentar'}</span>
      <span className="grid size-10 place-items-center rounded-full bg-crema text-rosa">
        <RetryIcon size={18} strokeWidth={2.2} className={cn(retrying && 'animate-spin')} />
      </span>
    </button>
  );
}
