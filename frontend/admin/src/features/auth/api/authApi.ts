import { ApiError } from '@/shared/api/apiError';
import { http } from '@/shared/api/httpClient';
import type { AdminUser } from '../model/types';

/** Sesión del panel: el backend la guarda en una cookie httpOnly (el JavaScript no ve el token). */
export const authApi = {
  async login(email: string, password: string): Promise<AdminUser> {
    if (!email.trim() || !password) throw new Error('Ingresa tu correo y contraseña.');
    return http.post<AdminUser>('/auth/login', { email: email.trim(), password });
  },

  async logout(): Promise<void> {
    await http.post<void>('/auth/logout');
  },

  /** Usuario de la sesión actual, o null si no hay sesión. */
  async current(): Promise<AdminUser | null> {
    try {
      return await http.get<AdminUser>('/auth/me');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return null;
      throw e;
    }
  },
};
