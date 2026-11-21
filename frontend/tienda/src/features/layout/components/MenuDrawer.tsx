import { useRef } from 'react';
import { ChevronDownIcon, CloseIcon, MenuIcon, WhatsAppIcon } from '@bk/ui';
import type { NavCategory } from '../model/navigation';

/** Isla: menú lateral con categorías y subcategorías (<dialog> nativo: atrapa el foco y se cierra con Esc). */
export function MenuDrawer({ categories, whatsappUrl }: { categories: NavCategory[]; whatsappUrl: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menú"
        onClick={() => dialog.current?.showModal()}
        className="grid size-11 place-items-center rounded-full text-crema transition-colors hover:bg-crema/10"
      >
        <MenuIcon size={22} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Menú"
        onClick={(e) => e.target === dialog.current && close()}
        className="m-0 h-dvh max-h-none w-[min(360px,90vw)] max-w-none bg-crema p-0 text-cacao backdrop:bg-cacao/45"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-linea px-5 py-4">
            <span className="text-lg font-semibold">Categorías</span>
            <button type="button" aria-label="Cerrar menú" onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-rosa-niebla">
              <CloseIcon size={20} />
            </button>
          </div>
          <nav aria-label="Categorías" className="flex-1 overflow-y-auto px-3 py-3">
            <ul className="flex flex-col gap-1">
              {categories.map((c) => (
                <li key={c.href}>
                  <details className="group rounded-2xl open:bg-rosa-niebla">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-2xl px-3 text-[15px] font-semibold hover:bg-rosa-niebla [&::-webkit-details-marker]:hidden">
                      {c.label}
                      <ChevronDownIcon size={18} className="transition-transform group-open:rotate-180" />
                    </summary>
                    <ul className="flex flex-col px-2 pb-2">
                      <li>
                        <a href={c.href} onClick={close} className="flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-rosa-oscuro hover:bg-crema">
                          Ver todo
                        </a>
                      </li>
                      {c.subcategories.map((s) => (
                        <li key={s.href}>
                          <a href={s.href} onClick={close} className="flex min-h-10 items-center rounded-xl px-3 text-sm text-cacao hover:bg-crema">
                            {s.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-linea p-5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener"
              className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-cacao px-5 text-[15px] font-semibold text-crema hover:bg-rosa-oscuro"
            >
              <WhatsAppIcon size={19} />
              Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}
