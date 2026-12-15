import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER, authApi } from './authApi';

// sessionStorage mínimo para el entorno de Node
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'sessionStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
});

describe('authApi (login de demostración)', () => {
  beforeEach(() => store.clear());

  it('entra con el usuario demo, sin importar mayúsculas en el correo', async () => {
    const user = await authApi.login(DEMO_USER.email.toUpperCase(), DEMO_USER.password);
    expect(user.email).toBe(DEMO_USER.email);
    expect(authApi.current()?.email).toBe(DEMO_USER.email);
  });

  it('rechaza otras credenciales y no crea sesión', async () => {
    await expect(authApi.login('otra@correo.com', DEMO_USER.password)).rejects.toThrow('incorrectos');
    await expect(authApi.login(DEMO_USER.email, 'mala')).rejects.toThrow('incorrectos');
    expect(authApi.current()).toBeNull();
  });

  it('cierra sesión', async () => {
    await authApi.login(DEMO_USER.email, DEMO_USER.password);
    await authApi.logout();
    expect(authApi.current()).toBeNull();
  });
});
