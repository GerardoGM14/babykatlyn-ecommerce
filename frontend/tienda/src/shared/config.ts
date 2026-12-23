const whatsappNumber = import.meta.env.PUBLIC_WHATSAPP_NUMBER ?? '51000000000';

export const config = {
  siteName: 'Baby Katlyn',
  tagline: 'Encanto y ternura',
  siteUrl: import.meta.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  /** Solo en el servidor (SSR): se lee en tiempo de ejecución para no fijarla en el build. */
  get apiUrl(): string {
    return (typeof process !== 'undefined' && process.env.API_URL) || 'http://localhost:8000/api/v1';
  },
  whatsappNumber,
  whatsappUrl: `https://wa.me/${whatsappNumber}`,
} as const;

/**
 * Enlace a WhatsApp con un mensaje ya escrito. `number` es el de Configuración (admin);
 * si no se pasa, se usa el del build (PUBLIC_WHATSAPP_NUMBER).
 */
export function whatsappLink(message?: string, number: string = config.whatsappNumber): string {
  const url = `https://wa.me/${number || config.whatsappNumber}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}
