import { http } from '@/shared/api/httpClient';
import type { StoreSettings } from '../model/types';

export const settingsApi = {
  get: () => http.get<StoreSettings>('/admin/configuracion'),
  update: (body: StoreSettings) => http.put<StoreSettings>('/admin/configuracion', body),
  changePassword: (currentPassword: string, newPassword: string) => http.put<void>('/auth/password', { currentPassword, newPassword }),
};
