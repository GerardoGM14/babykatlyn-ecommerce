import { mockLatency } from '@/shared/lib/mockLatency';
import type { AdminUser } from '../model/types';

/**
 * TODO(auth): conectar con POST /api/v1/auth/login (cookie httpOnly) y GET /auth/me.
 * Mientras tanto es un login de demostración que acepta cualquier correo y contraseña.
 */
const SESSION_KEY = 'bk-admin:demo-session';

export const authApi = {
  async login(email: string, password: string): Promise<AdminUser> {
    await mockLatency(700);
    if (!email.trim() || !password) throw new Error('Ingresa tu correo y contraseña.');
    const local = email.split('@')[0] ?? 'admin';
    const user: AdminUser = {
      id: 'usr_demo_01',
      name: local.charAt(0).toUpperCase() + local.slice(1),
      email,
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
