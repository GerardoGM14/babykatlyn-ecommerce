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

/** Enlace a WhatsApp con un mensaje ya escrito. Toda la compra se cierra por WhatsApp. */
export function whatsappLink(message?: string): string {
  return message ? `${config.whatsappUrl}?text=${encodeURIComponent(message)}` : config.whatsappUrl;
}
