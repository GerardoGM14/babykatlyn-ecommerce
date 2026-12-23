import { config } from '@/shared/config';
import type { HeroSlide, StoreSettings } from '../model/types';

/** Valores de respaldo si la API no responde (p. ej. en las páginas de error o mantenimiento). */
export const DEFAULT_SETTINGS: StoreSettings = {
  whatsappNumber: '',
  instagramUrl: '',
  tiktokUrl: '',
  address: '',
  schedule: '',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Baby+Katlyn',
  pickupAvailable: false,
  freeShippingFrom: 200,
  limaDeliveryFee: 10,
  provinceCarriers: ['Shalom', 'Olva'],
  provinceDeliveryTime: '3 días hábiles',
  paymentMethods: 'Yape o transferencia bancaria',
  paymentInstructions: '',
  whatsappChannelUrl: '',
  testimonials: [],
  faqs: [],
};

const TTL_MS = 5_000;

type Cached<T> = { at: number; value: Promise<T> };

export function createStoreContent(baseUrl: () => string = () => config.apiUrl, fetchFn: typeof fetch = (...args) => fetch(...args)) {
  let settingsCache: Cached<StoreSettings> | null = null;
  let bannersCache: Cached<HeroSlide[]> | null = null;

  async function get<T>(path: string): Promise<T> {
    const response = await fetchFn(`${baseUrl()}${path}`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`La API respondió ${response.status} en ${path}`);
    return (await response.json()) as T;
  }

  function cached<T>(cache: Cached<T> | null, load: () => Promise<T>, fallback: T, store: (c: Cached<T> | null) => void): Promise<T> {
    const now = Date.now();
    if (cache && now - cache.at <= TTL_MS) return cache.value;
    // Nunca falla: con la API caída se usan los valores de respaldo (y no se guardan en caché).
    const value = load().catch(() => {
      store(null);
      return fallback;
    });
    store({ at: now, value });
    return value;
  }

  return {
    /** Configuración de la tienda (WhatsApp, envíos, pagos…); nunca lanza error. */
    settings(): Promise<StoreSettings> {
      return cached(
        settingsCache,
        async () => ({ ...DEFAULT_SETTINGS, ...(await get<Partial<StoreSettings>>('/catalogo/configuracion')) }),
        DEFAULT_SETTINGS,
        (c) => (settingsCache = c),
      );
    },

    /** Banners visibles del carrusel; con la API caída, ninguno. */
    banners(): Promise<HeroSlide[]> {
      return cached(bannersCache, () => get<HeroSlide[]>('/catalogo/banners'), [], (c) => (bannersCache = c));
    },
  };
}

export const storeContent = createStoreContent();

/** Número de WhatsApp: el de Configuración y, si está vacío, el del build (PUBLIC_WHATSAPP_NUMBER). */
export function whatsappNumberOf(settings: StoreSettings): string {
  return settings.whatsappNumber || config.whatsappNumber;
}

/** Dirección y horario solo si la dueña ya los llenó (no los textos de ejemplo entre corchetes). */
export function filled(text: string): string | null {
  const value = text.trim();
  return value && !value.startsWith('[') ? value : null;
}
