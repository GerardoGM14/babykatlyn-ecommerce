import { http } from './httpClient';

export type MediaFolder = 'productos' | 'banners';

export const mediaApi = {
  /** Sube una foto; el servidor la convierte a WebP y devuelve su URL pública. */
  async upload(file: File, folder: MediaFolder): Promise<string> {
    const form = new FormData();
    form.append('archivo', file);
    const { url } = await http.upload<{ url: string }>(`/admin/media?carpeta=${folder}`, form);
    return url;
  },
};
