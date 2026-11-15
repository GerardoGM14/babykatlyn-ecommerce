import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { AlertIcon, buttonClasses } from '@bk/ui';
import { ApiError, clientReference } from '@/shared/api/apiError';

/** Error no controlado en una ruta del panel. Muestra el código para reportarlo. */
export function RouteErrorPage() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : error instanceof ApiError ? error.status : 500;
  const reference = error instanceof ApiError ? error.reference : clientReference(status);
  console.error(`[${reference}]`, error);

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="flex max-w-[460px] flex-col items-center gap-3 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-rosa-niebla text-rosa">
          <AlertIcon size={26} />
        </span>
        <h1 className="text-2xl font-semibold">Algo falló en el panel</h1>
        <p className="text-[15px] text-cacao-suave">
          Recarga la página. Si vuelve a pasar, comparte este código: <strong className="text-cacao">{reference}</strong>
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5">
          <button type="button" onClick={() => window.location.reload()} className={buttonClasses({ size: 'sm' })}>
            Recargar
          </button>
          <a href="/admin/" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Ir al resumen
          </a>
        </div>
      </div>
    </main>
  );
}
