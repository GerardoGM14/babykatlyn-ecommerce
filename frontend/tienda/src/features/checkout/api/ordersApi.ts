import { CatalogApiError } from '@/features/catalog/api/catalogRepository';
import type { DeliveryType } from '../model/checkout';

export type OrderConfirmation = {
  code: string;
  status: string;
  createdAt: string;
  firstName: string;
  deliveryType: DeliveryType;
  items: Array<{ productSlug: string; productName: string; code: string | null; size: string | null; unitPrice: number; quantity: number; imageUrl: string | null }>;
  subtotal: number;
  shipping: number;
  total: number;
};

/** Desde el navegador: misma URL del sitio (/api, nginx o el proxy de desarrollo la llevan al backend). */
export async function placeOrder(payload: unknown, voucher: File, fetchFn: typeof fetch = fetch): Promise<OrderConfirmation> {
  const form = new FormData();
  form.append('pedido', JSON.stringify(payload));
  form.append('voucher', voucher);
  let response: Response;
  try {
    response = await fetchFn('/api/v1/pedidos', { method: 'POST', body: form });
  } catch {
    throw new Error('No pudimos conectar con la tienda. Revisa tu internet e inténtalo otra vez.');
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string; reference?: string } } | null;
    const reference = body?.error?.reference ? ` (código ${body.error.reference})` : '';
    throw new Error(`${body?.error?.message ?? 'No pudimos registrar tu pedido.'}${reference}`);
  }
  return (await response.json()) as OrderConfirmation;
}

/** En el servidor (SSR): la confirmación del pedido, o null si el código no existe. */
export async function fetchOrder(apiUrl: string, code: string, fetchFn: typeof fetch = fetch): Promise<OrderConfirmation | null> {
  let response: Response;
  try {
    response = await fetchFn(`${apiUrl}/pedidos/${encodeURIComponent(code)}`, { headers: { Accept: 'application/json' } });
  } catch {
    throw new CatalogApiError(503, 'No pudimos conectar con la API.');
  }
  if (response.status === 404) return null;
  // 503 (mantenimiento) lo convierte el middleware en la página de mantenimiento.
  if (!response.ok) throw new CatalogApiError(response.status, `La API respondió ${response.status}`);
  return (await response.json()) as OrderConfirmation;
}
