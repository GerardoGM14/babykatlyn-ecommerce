import { afterEach, describe, expect, it, vi } from 'vitest';
import { bag, MAX_QUANTITY, type BagItem } from '@/features/bag/model/bagStore';
import { fetchOrder, placeOrder } from './api/ordersApi';
import { EMPTY_CUSTOMER, missingForFreeShipping, orderPayload, shippingFor, subtotal, validateCustomer, type CheckoutSettings } from './model/checkout';

const settings: CheckoutSettings = {
  freeShippingFrom: 200,
  limaDeliveryFee: 10,
  provinceCarriers: ['Shalom', 'Olva'],
  provinceDeliveryTime: '3 días',
  pickupAvailable: false,
  paymentMethods: 'Yape',
  paymentInstructions: '',
  address: '',
};

const item = (over: Partial<BagItem> = {}): BagItem => ({
  productSlug: 'vel003',
  name: 'Vestido',
  size: '1 año',
  unitPrice: 60,
  imageUrl: null,
  quantity: 1,
  ...over,
});

afterEach(() => vi.unstubAllGlobals());

describe('checkout: montos', () => {
  it('subtotal redondeado a céntimos', () => {
    expect(subtotal([item({ unitPrice: 19.9, quantity: 3 })])).toBe(59.7);
  });

  it('Lima cobra tarifa plana salvo que la ropa llegue al mínimo; provincia y recojo no cobran', () => {
    expect(shippingFor([item()], 'lima', settings)).toBe(10);
    expect(shippingFor([item({ quantity: 4 })], 'lima', settings)).toBe(0);
    expect(shippingFor([item({ unitPrice: 300, isClothing: false })], 'lima', settings)).toBe(10);
    expect(shippingFor([item()], 'provincia', settings)).toBe(0);
    expect(shippingFor([item()], 'recojo', settings)).toBe(0);
    expect(shippingFor([item({ quantity: 10 })], 'lima', { ...settings, freeShippingFrom: 0 })).toBe(10);
  });

  it('cuánto falta para el envío gratis (los ítems antiguos sin el dato cuentan como ropa)', () => {
    expect(missingForFreeShipping([item()], settings)).toBe(140);
    expect(missingForFreeShipping([item({ quantity: 4 })], settings)).toBe(0);
    expect(missingForFreeShipping([item({ isClothing: false })], settings)).toBe(200);
    expect(missingForFreeShipping([item()], { ...settings, freeShippingFrom: 0 })).toBe(0);
  });
});

describe('checkout: datos de la clienta', () => {
  const lima = { ...EMPTY_CUSTOMER, customerName: 'Ana', phone: '987 654 321', district: 'Surco', address: 'Calle 1' };

  it('pide distrito y dirección en Lima', () => {
    expect(validateCustomer(lima, settings)).toEqual({});
    expect(Object.keys(validateCustomer({ ...lima, district: '', address: ' ' }, settings))).toEqual(['district', 'address']);
    expect(validateCustomer({ ...lima, customerName: 'A', phone: '12' }, settings)).toMatchObject({ customerName: expect.any(String), phone: expect.any(String) });
  });

  it('pide ciudad, agencia válida y DNI en provincia', () => {
    const prov = { ...lima, deliveryType: 'provincia' as const, city: 'Cusco', carrier: 'Shalom', document: '12345678' };
    expect(validateCustomer(prov, settings)).toEqual({});
    expect(Object.keys(validateCustomer({ ...prov, city: '', carrier: 'DHL', document: '12' }, settings))).toEqual(['city', 'carrier', 'document']);
  });

  it('el recojo solo si la tienda lo ofrece', () => {
    const recojo = { ...lima, deliveryType: 'recojo' as const };
    expect(validateCustomer(recojo, settings).deliveryType).toBeDefined();
    expect(validateCustomer(recojo, { ...settings, pickupAvailable: true })).toEqual({});
  });

  it('el pedido solo lleva los campos de la entrega elegida', () => {
    const payload = orderPayload({ ...lima, city: 'no va', notes: '  regalo ' }, [item({ quantity: 2 })]);
    expect(payload).toMatchObject({ deliveryType: 'lima', district: 'Surco', city: null, carrier: null, document: null, reference: null, notes: 'regalo' });
    expect(payload.items).toEqual([{ slug: 'vel003', size: '1 año', quantity: 2 }]);
    const prov = orderPayload({ ...lima, deliveryType: 'provincia', city: 'Cusco', carrier: 'Olva', document: '12345678' }, []);
    expect(prov).toMatchObject({ district: null, address: null, city: 'Cusco', carrier: 'Olva', document: '12345678' });
  });
});

describe('bolsa', () => {
  it('suma repetidos, cambia cantidades con tope, quita y vacía', () => {
    bag.clear();
    const base = { productSlug: 'a', name: 'A', size: null, unitPrice: 10, imageUrl: null };
    bag.add(base);
    bag.add(base);
    bag.add({ ...base, size: 'M' });
    expect(bag.items().map((i) => [i.size, i.quantity])).toEqual([[null, 2], ['M', 1]]);
    expect(bag.count(bag.items())).toBe(3);

    bag.setQuantity(base, 99);
    expect(bag.items()[0]!.quantity).toBe(MAX_QUANTITY);
    bag.add(base);
    expect(bag.items()[0]!.quantity).toBe(MAX_QUANTITY);
    bag.setQuantity(base, 0);
    expect(bag.items()[0]!.quantity).toBe(1);

    bag.remove({ productSlug: 'a', size: 'M' });
    expect(bag.items()).toHaveLength(1);
    bag.clear();
    expect(bag.items()).toEqual([]);
  });
});

describe('API de pedidos', () => {
  it('envía el pedido como multipart y devuelve la confirmación', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ code: 'BK-ABC123' }), { status: 201 }));
    const order = await placeOrder({ a: 1 }, new File(['x'], 'v.jpg'), fetchFn as unknown as typeof fetch);
    expect(order.code).toBe('BK-ABC123');
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/v1/pedidos');
    const form = init.body as FormData;
    expect(form.get('pedido')).toBe('{"a":1}');
    expect(form.get('voucher')).toBeInstanceOf(File);
  });

  it('muestra el mensaje del backend con su código de referencia', async () => {
    const fail = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'Elige una talla válida.', reference: 'KTL-422-AAAA' } }), { status: 422 }));
    await expect(placeOrder({}, new File([], 'v.jpg'), fail as unknown as typeof fetch)).rejects.toThrow('Elige una talla válida. (código KTL-422-AAAA)');
    const offline = vi.fn(async () => Promise.reject(new TypeError('offline')));
    await expect(placeOrder({}, new File([], 'v.jpg'), offline as unknown as typeof fetch)).rejects.toThrow('Revisa tu internet');
    const html = vi.fn(async () => new Response('<html>', { status: 502 }));
    await expect(placeOrder({}, new File([], 'v.jpg'), html as unknown as typeof fetch)).rejects.toThrow('No pudimos registrar tu pedido.');
  });

  it('confirmación en el servidor: null si no existe, 503 para mantenimiento', async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify({ code: 'BK-1' })));
    expect((await fetchOrder('http://api', 'bk 1', ok as unknown as typeof fetch))?.code).toBe('BK-1');
    expect(ok.mock.calls[0]).toEqual(['http://api/pedidos/bk%201', expect.anything()]);
    const missing = vi.fn(async () => new Response('{}', { status: 404 }));
    expect(await fetchOrder('http://api', 'x', missing as unknown as typeof fetch)).toBeNull();
    const down = vi.fn(async () => new Response('{}', { status: 503 }));
    await expect(fetchOrder('http://api', 'x', down as unknown as typeof fetch)).rejects.toMatchObject({ status: 503 });
    const offline = vi.fn(async () => Promise.reject(new TypeError('x')));
    await expect(fetchOrder('http://api', 'x', offline as unknown as typeof fetch)).rejects.toMatchObject({ status: 503 });
  });
});
