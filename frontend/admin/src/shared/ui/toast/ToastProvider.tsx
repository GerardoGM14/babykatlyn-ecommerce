import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertIcon, CheckIcon, CloseIcon, InfoIcon, cn } from '@bk/ui';

export type ToastTone = 'success' | 'error' | 'info';

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Acción opcional, p. ej. "Deshacer". */
  action?: { label: string; onClick: () => void };
  durationMs?: number;
};

type Toast = ToastInput & { id: number; tone: ToastTone };

type ToastApi = { toast: (input: ToastInput) => void };

const ToastContext = createContext<ToastApi | null>(null);
const MAX_VISIBLE = 4;

const toneStyle: Record<ToastTone, { icon: ReactNode; bubble: string }> = {
  success: { icon: <CheckIcon size={16} strokeWidth={2.4} />, bubble: 'bg-rosa-logo text-rosa-oscuro' },
  error: { icon: <AlertIcon size={17} strokeWidth={2.2} />, bubble: 'bg-rosa text-white' },
  info: { icon: <InfoIcon size={17} strokeWidth={2.2} />, bubble: 'bg-osito text-cacao' },
};

/** Toasts abajo a la derecha. Se cierran solos; pasar el mouse no los pausa para mantenerlo simple. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { ...input, id, tone: input.tone ?? 'success' }].slice(-MAX_VISIBLE));
      window.setTimeout(() => dismiss(id), input.durationMs ?? (input.action ? 6500 : 4500));
    },
    [dismiss],
  );

  const api = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <section
        aria-label="Notificaciones"
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(380px,calc(100vw-32px))] flex-col gap-2.5"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex animate-toast-in items-start gap-3 rounded-2xl border border-linea bg-white p-4"
          >
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', toneStyle[t.tone].bubble)}>
              {toneStyle[t.tone].icon}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[14.5px] font-semibold">{t.title}</p>
              {t.description && <p className="mt-0.5 text-[13.5px] text-cacao-suave">{t.description}</p>}
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action?.onClick();
                    dismiss(t.id);
                  }}
                  className="mt-2 text-[13.5px] font-semibold text-rosa-oscuro underline underline-offset-4 hover:text-cacao"
                >
                  {t.action.label}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Cerrar notificación"
              className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-full text-cacao-suave hover:bg-rosa-niebla hover:text-cacao"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        ))}
      </section>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>');
  return ctx;
}
