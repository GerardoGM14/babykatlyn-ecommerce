import type { FaqItem, StoreSettings } from '@/features/store/model/types';
import { shortMoney } from '@/shared/lib/money';

/**
 * Preguntas de la portada: las que la dueña escribió en Configuración o, si aún no hay,
 * unas armadas solo con datos reales de la tienda (envíos y pagos).
 */
export function faqsFor(s: StoreSettings): FaqItem[] {
  if (s.faqs.length > 0) return s.faqs;
  const carriers = s.provinceCarriers.join(' u ');
  const free = s.freeShippingFrom > 0 ? ` Es gratis si tu compra de ropa suma ${shortMoney(s.freeShippingFrom)} o más.` : '';
  return [
    {
      question: '¿Cuánto cuesta el envío?',
      answer: `En Lima el delivery cuesta ${shortMoney(s.limaDeliveryFee)}.${free}${carriers ? ` A provincia enviamos por ${carriers} y el envío se paga al recoger en la agencia.` : ''}`,
    },
    ...(carriers ? [{ question: '¿Cuánto demora el envío a provincia?', answer: `Aproximadamente ${s.provinceDeliveryTime} por ${carriers}.` }] : []),
    {
      question: '¿Cómo pago?',
      answer: `Por ${s.paymentMethods}. Al terminar tu pedido en la bolsa subes la captura del pago y listo.`,
    },
    {
      question: '¿Cómo elijo la talla?',
      answer: 'Las tallas van por edad. Si tienes dudas entre dos tallas, escríbenos por WhatsApp y te ayudamos.',
    },
  ];
}
