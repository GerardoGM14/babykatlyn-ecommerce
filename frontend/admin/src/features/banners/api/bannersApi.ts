import { http } from '@/shared/api/httpClient';
import type { Banner, BannerInput } from '../model/types';

export const bannersApi = {
  list: () => http.get<Banner[]>('/admin/banners'),
  create: (body: BannerInput) => http.post<Banner>('/admin/banners', body),
  update: (id: number, body: BannerInput) => http.put<Banner>(`/admin/banners/${id}`, body),
  reorder: (ids: number[]) => http.put<Banner[]>('/admin/banners/orden', { ids: ids.map(String) }),
  remove: (id: number) => http.delete<void>(`/admin/banners/${id}`),
};
