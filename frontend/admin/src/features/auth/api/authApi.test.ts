import { afterEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, mockFetch } from '@/shared/api/testing';
import { authApi } from './authApi';

const user = { id: '1', name: 'Katlyn', email: 'duena@babykatlyn.pe', role: 'admin' };
const unauthorized = () =>
  jsonResponse({ error: { status: 401, code: 'unauthorized', message: 'Correo o contraseña incorrectos.', reference: 'KTL-401-0000' } }, 401);

afterEach(() => vi.unstubAllGlobals());

describe('authApi', () => {
  it('inicia sesión en el backend', async () => {
    const fetchMock = mockFetch(() => jsonResponse(user));
    expect(await authApi.login('  duena@babykatlyn.pe ', 'clave')).toEqual(user);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v1/auth/login');
    expect(JSON.parse(String(init.body))).toEqual({ email: 'duena@babykatlyn.pe', password: 'clave' });
  });

  it('pide correo y contraseña antes de llamar al servidor', async () => {
    const fetchMock = mockFetch(() => jsonResponse(user));
    await expect(authApi.login(' ', '')).rejects.toThrow('Ingresa tu correo y contraseña.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del backend si las credenciales no son válidas', async () => {
    mockFetch(unauthorized);
    await expect(authApi.login('otra@correo.pe', 'mala')).rejects.toThrow('incorrectos');
  });

  it('current devuelve el usuario o null si no hay sesión', async () => {
    mockFetch(() => jsonResponse(user));
    expect(await authApi.current()).toEqual(user);
    mockFetch(unauthorized);
    expect(await authApi.current()).toBeNull();
  });

  it('current propaga otros errores (servidor caído)', async () => {
    mockFetch(() => jsonResponse({ error: { status: 503, code: 'x', message: 'Mantenimiento', reference: 'KTL-503-0000' } }, 503));
    await expect(authApi.current()).rejects.toMatchObject({ status: 503 });
  });

  it('cierra sesión', async () => {
    const fetchMock = mockFetch(() => new Response(null, { status: 204 }));
    await authApi.logout();
    expect(fetchMock.mock.calls[0]).toEqual(['/api/v1/auth/logout', expect.objectContaining({ method: 'POST' })]);
  });
});
