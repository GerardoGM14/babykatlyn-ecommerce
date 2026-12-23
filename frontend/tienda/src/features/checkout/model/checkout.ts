import type { BagItem } from '@/features/bag/model/bagStore';
import type { StoreSettings } from '@/features/store/model/types';

export type DeliveryType = 'lima' | 'provincia' | 'recojo';

export type CustomerForm = {
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  district: string;
  address: string;
  reference: string;
  city: string;
  carrier: string;
  document: string;
  notes: string;
};

export type CheckoutSettings = Pick<
  StoreSettings,
  'freeShippingFrom' | 'limaDeliveryFee' | 'provinceCarriers' | 'provinceDeliveryTime' | 'pickupAvailable' | 'paymentMethods' | 'paymentInstructions' | 'address'
>;

export const EMPTY_CUSTOMER: CustomerForm = {
  customerName: '',
  phone: '',
  deliveryType: 'lima',
  district: '',
  address: '',
  reference: '',
  city: '',
  carrier: '',
  document: '',
  notes: '',
};

export function subtotal(items: BagItem[]): number {
  return round(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Envío estimado (el servidor recalcula con los precios actuales).
 * Lima: tarifa plana, gratis si la ropa suma el mínimo. Provincia: se paga en la agencia. Recojo: gratis.
 */
export function shippingFor(items: BagItem[], delivery: DeliveryType, settings: CheckoutSettings): number {
  if (delivery !== 'lima') return 0;
  const clothing = items.filter((i) => i.isClothing !== false).reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  return settings.freeShippingFrom > 0 && clothing >= settings.freeShippingFrom ? 0 : settings.limaDeliveryFee;
}

/** Cuánto falta en ropa para el envío gratis en Lima (0 si ya aplica o no hay envío gratis). */
export function missingForFreeShipping(items: BagItem[], settings: CheckoutSettings): number {
  if (settings.freeShippingFrom <= 0) return 0;
  const clothing = items.filter((i) => i.isClothing !== false).reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  return Math.max(0, round(settings.freeShippingFrom - clothing));
}

export type CustomerErrors = Partial<Record<keyof CustomerForm, string>>;

export function validateCustomer(form: CustomerForm, settings: CheckoutSettings): CustomerErrors {
  const errors: CustomerErrors = {};
  const phone = form.phone.replace(/\D/g, '');
  if (form.customerName.trim().length < 2) errors.customerName = 'Escribe tu nombre.';
  if (phone.length < 6 || phone.length > 15) errors.phone = 'Escribe un celular válido.';
  if (form.deliveryType === 'lima') {
    if (!form.district.trim()) errors.district = 'Escribe tu distrito.';
    if (!form.address.trim()) errors.address = 'Escribe tu dirección.';
  }
  if (form.deliveryType === 'provincia') {
    if (!form.city.trim()) errors.city = 'Escribe tu ciudad.';
    if (!settings.provinceCarriers.includes(form.carrier)) errors.carrier = 'Elige una agencia.';
    if (!/^\d{8,12}$/.test(form.document.trim())) errors.document = 'La agencia pide tu DNI (8 dígitos) o CE.';
  }
  if (form.deliveryType === 'recojo' && !settings.pickupAvailable) errors.deliveryType = 'El recojo en tienda no está disponible.';
  return errors;
}

/** Lo que se envía a la API: solo los campos del tipo de entrega elegido. */
export function orderPayload(form: CustomerForm, items: BagItem[]) {
  const lima = form.deliveryType === 'lima';
  const provincia = form.deliveryType === 'provincia';
  return {
    customerName: form.customerName.trim(),
    phone: form.phone.trim(),
    deliveryType: form.deliveryType,
    district: lima ? form.district.trim() : null,
    address: lima ? form.address.trim() : null,
    reference: lima ? form.reference.trim() || null : null,
    city: provincia ? form.city.trim() : null,
    carrier: provincia ? form.carrier : null,
    document: provincia ? form.document.trim() : null,
    notes: form.notes.trim() || null,
    items: items.map((i) => ({ slug: i.productSlug, size: i.size, quantity: i.quantity })),
  };
}
