import { defineMiddleware } from 'astro:middleware';
import { CatalogApiError } from '@/features/catalog/api/catalogRepository';

/** Si la API está en mantenimiento (MAINTENANCE_MODE) o no responde, la clienta ve /mantenimiento y no un 500. */
export const onRequest = defineMiddleware(async (context, next) => {
  try {
    return await next();
  } catch (error) {
    if (error instanceof CatalogApiError && error.status === 503) {
      // Una isla de servidor no puede recibir la página entera: sin respuesta 200 conserva su skeleton.
      if (context.url.pathname.startsWith('/_server-islands/')) return new Response(null, { status: 503 });
      if (context.url.pathname !== '/mantenimiento') return context.rewrite('/mantenimiento');
    }
    throw error;
  }
});
