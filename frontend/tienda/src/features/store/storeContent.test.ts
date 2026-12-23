import { describe, expect, it, vi } from 'vitest';
import { shortMoney } from '@/shared/lib/money';
import { whatsappLink } from '@/shared/config';
import { DEFAULT_SETTINGS, createStoreContent, filled, whatsappNumberOf } from './api/storeContent';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('contenido de la tienda (API)', () => {
  it('la configuración completa los campos faltantes con los valores por defecto', async () => {
    const fetchFn = vi.fn(async () => json({ whatsappNumber: '51987654321', limaDeliveryFee: 12 }));
    const content = createStoreContent(() => 'http://api', fetchFn as unknown as typeof fetch);
    const settings = await content.settings();
    expect(settings.limaDeliveryFee).toBe(12);
    expect(settings.provinceCarriers).toEqual(DEFAULT_SETTINGS.provinceCarriers);
    expect(fetchFn).toHaveBeenCalledWith('http://api/catalogo/configuracion', expect.anything());
  });

  it('se guarda unos segundos para no pedirla en cada componente', async () => {
    const fetchFn = vi.fn(async () => json([]));
    const content = createStoreContent(() => 'http://api', fetchFn as unknown as typeof fetch);
    await Promise.all([content.banners(), content.banners(), content.banners()]);
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('con la API caída usa los valores de respaldo y no los guarda', async () => {
    let calls = 0;
    const fetchFn = vi.fn(async () => (++calls === 1 ? json({}, 503) : json([{ id: '1' }])));
    const content = createStoreContent(() => 'http://api', fetchFn as unknown as typeof fetch);
    expect(await content.banners()).toEqual([]);
    expect(await content.banners()).toEqual([{ id: '1' }]);

    const offline = createStoreContent(() => 'http://api', (() => Promise.reject(new TypeError('x'))) as typeof fetch);
    expect(await offline.settings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('ayudas', () => {
  it('WhatsApp: el número de Configuración o, si falta, el del build', () => {
    expect(whatsappNumberOf({ ...DEFAULT_SETTINGS, whatsappNumber: '51999' })).toBe('51999');
    expect(whatsappNumberOf(DEFAULT_SETTINGS)).toBe('51000000000');
    expect(whatsappLink('Hola', '51999')).toBe('https://wa.me/51999?text=Hola');
    expect(whatsappLink(undefined, '')).toBe('https://wa.me/51000000000');
  });

  it('dirección y horario solo si ya están llenos', () => {
    expect(filled('[Dirección de la tienda]')).toBeNull();
    expect(filled('  ')).toBeNull();
    expect(filled(' Av. Lima 123 ')).toBe('Av. Lima 123');
  });

  it('montos cortos para textos', () => {
    expect(shortMoney(200)).toBe('S/200');
    expect(shortMoney(12.5)).toBe('S/12.50');
  });
});

describe('preguntas frecuentes de la portada', () => {
  it('usa las de Configuración si hay', async () => {
    const { faqsFor } = await import('@/features/home/model/faq');
    const faqs = [{ question: '¿Hacen cambios?', answer: 'Sí.' }];
    expect(faqsFor({ ...DEFAULT_SETTINGS, faqs })).toBe(faqs);
  });

  it('si no hay, las arma con los datos reales de envío y pago', async () => {
    const { faqsFor } = await import('@/features/home/model/faq');
    const faqs = faqsFor({ ...DEFAULT_SETTINGS, limaDeliveryFee: 12, paymentMethods: 'Yape' });
    expect(faqs.map((f) => f.question)).toEqual(['¿Cuánto cuesta el envío?', '¿Cuánto demora el envío a provincia?', '¿Cómo pago?', '¿Cómo elijo la talla?']);
    expect(faqs[0]!.answer).toContain('S/12');
    expect(faqs[0]!.answer).toContain('gratis si tu compra de ropa suma S/200');
    expect(faqs[2]!.answer).toContain('Por Yape');

    const sinProvincia = faqsFor({ ...DEFAULT_SETTINGS, provinceCarriers: [], freeShippingFrom: 0 });
    expect(sinProvincia).toHaveLength(3);
    expect(sinProvincia[0]!.answer).not.toContain('gratis');
  });
});
