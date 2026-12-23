import type { DeliveryType, OrderStatus } from './types';

export const ORDER_STATUSES: OrderStatus[] = ['nuevo', 'pagado', 'enviado', 'entregado', 'cancelado'];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  nuevo: 'Por revisar',
  pagado: 'Pago verificado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

/** Colores de la píldora de estado (solo tonos de la marca). */
export const STATUS_STYLES: Record<OrderStatus, string> = {
  nuevo: 'bg-rosa text-white',
  pagado: 'bg-rosa-logo text-rosa-oscuro',
  enviado: 'bg-osito text-cacao',
  entregado: 'bg-cacao text-crema',
  cancelado: 'border border-linea bg-white text-cacao-suave line-through',
};

/** El siguiente paso habitual, para el botón principal del detalle. */
export const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  nuevo: { status: 'pagado', label: 'Confirmar pago' },
  pagado: { status: 'enviado', label: 'Marcar como enviado' },
  enviado: { status: 'entregado', label: 'Marcar como entregado' },
};

export const DELIVERY_LABELS: Record<DeliveryType, string> = {
  lima: 'Delivery en Lima',
  provincia: 'Envío a provincia',
  recojo: 'Recojo en tienda',
};

const dateFormat = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function orderDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** Enlace para escribirle a la clienta por WhatsApp (los números peruanos de 9 dígitos llevan 51). */
export function customerWhatsapp(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const full = digits.length === 9 ? `51${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}
