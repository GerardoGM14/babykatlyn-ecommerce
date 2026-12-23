import { http } from '@/shared/api/httpClient';
import type { AdminCategory, CategoryInput } from '../model/types';

export const categoriesApi = {
  list: () => http.get<AdminCategory[]>('/admin/categorias'),
  create: (body: CategoryInput) => http.post<AdminCategory>('/admin/categorias', body),
  update: (slug: string, body: CategoryInput) => http.put<AdminCategory>(`/admin/categorias/${encodeURIComponent(slug)}`, body),
  reorder: (slugs: string[]) => http.put<AdminCategory[]>('/admin/categorias/orden', { ids: slugs }),
  remove: (slug: string) => http.delete<void>(`/admin/categorias/${encodeURIComponent(slug)}`),
};
