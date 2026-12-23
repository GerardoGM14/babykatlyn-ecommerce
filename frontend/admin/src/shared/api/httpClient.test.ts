import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiError';
import { UNAUTHORIZED_EVENT, http } from './httpClient';
import { jsonResponse, mockFetch } from './testing';

afterEach(() => vi.unstubAllGlobals());

describe('httpClient', () => {
  it('envía JSON con la cookie de sesión y devuelve el cuerpo', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    expect(await http.patch('/x', { a: 1 })).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v1/x');
    expect(init).toMatchObject({ method: 'PATCH', body: '{"a":1}', credentials: 'same-origin' });
  });

  it('una respuesta 204 no tiene cuerpo', async () => {
    mockFetch(() => new Response(null, { status: 204 }));
    expect(await http.post('/auth/logout')).toBeUndefined();
  });

  it('traduce el formato de error del backend a ApiError', async () => {
    mockFetch(() =>
      jsonResponse(
        { error: { status: 422, code: 'validation_error', message: 'Precio no válido', reference: 'KTL-422-ABCD' } },
        422,
      ),
    );
    const error = await http.put('/x', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, message: 'Precio no válido', reference: 'KTL-422-ABCD' });
  });

  it('si el error no es JSON usa la referencia de la cabecera', async () => {
    mockFetch(() => new Response('<html>', { status: 502, statusText: 'Bad Gateway', headers: { 'X-Error-Reference': 'KTL-502-0001' } }));
    await expect(http.get('/x')).rejects.toMatchObject({ status: 502, reference: 'KTL-502-0001' });
  });

  it('sin conexión responde como 503', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed to fetch')));
    await expect(http.delete('/x')).rejects.toMatchObject({ status: 503, code: 'network_error' });
  });

  it('avisa cuando la sesión venció (401)', async () => {
    const target = new EventTarget();
    const listener = vi.fn();
    target.addEventListener(UNAUTHORIZED_EVENT, listener);
    vi.stubGlobal('dispatchEvent', (e: Event) => target.dispatchEvent(e));
    mockFetch(() => jsonResponse({ error: { status: 401, code: 'unauthorized', message: 'x', reference: 'KTL-401-0000' } }, 401));
    await expect(http.get('/admin/productos')).rejects.toBeInstanceOf(ApiError);
    expect(listener).toHaveBeenCalledOnce();
  });
});
