import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CloseIcon, buttonClasses, cn } from '@bk/ui';

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Ancho máximo en píxeles (en el celular ocupa todo el ancho). */
  width?: number;
};

/** Diálogo modal nativo (<dialog>): foco atrapado, Esc cierra y fondo oscurecido. */
export function Dialog({ open, onClose, title, subtitle, children, width = 520 }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      style={{ maxWidth: `min(${width}px, calc(100vw - 24px))` }}
      className="m-auto max-h-[calc(100dvh-24px)] w-full overflow-y-auto rounded-3xl border border-linea bg-white p-0 text-cacao backdrop:bg-cacao/40"
    >
      {open && (
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-xl font-semibold">
                {title}
              </h2>
              {subtitle && <p className="truncate text-sm text-cacao-suave">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-rosa-niebla">
              <CloseIcon size={18} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Confirmación para acciones que no se pueden deshacer. */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onClose={onClose} title={title} width={420}>
      <p className="text-[15px] text-cacao-suave">{text}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
          Cancelar
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
            }
          }}
          className={cn(buttonClasses({ size: 'sm' }), 'bg-rosa-oscuro')}
        >
          {busy ? 'Un momento…' : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
