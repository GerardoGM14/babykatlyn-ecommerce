import { useState, type FormEvent } from 'react';
import { CheckIcon } from '@bk/ui';

/** Isla: "¿Te avisamos cuando volvamos?" en la página de mantenimiento. */
export function NotifyForm() {
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // TODO(backend): POST /api/v1/avisos con el correo cuando exista el endpoint.
    setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className="flex items-center gap-2.5 text-[15.5px] font-semibold">
        <span className="grid size-8 place-items-center rounded-full bg-rosa-logo text-rosa-oscuro">
          <CheckIcon size={16} strokeWidth={2.6} />
        </span>
        Listo, te escribiremos apenas abramos.
      </p>
    );
  }

  return (
    <>
      <p className="text-[15.5px] font-semibold">¿Te avisamos cuando volvamos?</p>
      <form onSubmit={onSubmit} className="flex w-full flex-wrap justify-center gap-2.5">
        <label htmlFor="aviso-correo" className="sr-only">
          Tu correo
        </label>
        <input
          id="aviso-correo"
          type="email"
          required
          autoComplete="email"
          placeholder="tu@correo.com"
          className="h-[50px] min-w-0 flex-[1_1_220px] rounded-full border-[1.5px] border-rosa-corazon bg-crema px-[18px] text-[15px] text-cacao placeholder:text-cacao-suave focus:border-rosa focus:outline-none"
        />
        <button
          type="submit"
          className="h-[50px] rounded-full bg-rosa px-6 text-[15px] font-semibold text-white hover:bg-rosa-oscuro"
        >
          Avisarme
        </button>
      </form>
    </>
  );
}
