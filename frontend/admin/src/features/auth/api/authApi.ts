import { mockLatency } from '@/shared/lib/mockLatency';
import type { AdminUser } from '../model/types';

/**
 * TODO(auth): conectar con POST /api/v1/auth/login (cookie httpOnly) y GET /auth/me.
 * Mientras no exista el login del backend, solo entra el usuario de demostración.
 * No es seguridad real (las credenciales viajan en el JavaScript del admin): sirve para que la dueña
 * revise el panel. El admin aún no guarda cambios en el servidor, así que no hay datos que proteger.
 */
const SESSION_KEY = 'bk-admin:demo-session';

export const DEMO_USER = {
  email: 'demo@babykatlyn.pe',
  password: 'Katlyn-Demo-2026',
} as const;

export const authApi = {
  async login(email: string, password: string): Promise<AdminUser> {
    await mockLatency(700);
    if (!email.trim() || !password) throw new Error('Ingresa tu correo y contraseña.');
    if (email.trim().toLowerCase() !== DEMO_USER.email || password !== DEMO_USER.password) {
      throw new Error('Correo o contraseña incorrectos.');
    }
    const user: AdminUser = {
      id: 'usr_demo_01',
      name: 'Demo',
      email: DEMO_USER.email,
      role: 'admin',
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },

  async logout(): Promise<void> {
    sessionStorage.removeItem(SESSION_KEY);
  },

  current(): AdminUser | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AdminUser) : null;
    } catch {
      return null;
    }
  },
};
