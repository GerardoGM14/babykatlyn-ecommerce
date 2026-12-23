import { download, http } from '@/shared/api/httpClient';

export type ImportRow = {
  row: number;
  action: 'crear' | 'actualizar' | 'error';
  name: string;
  code: string | null;
  messages: string[];
};

export type ImportResult = {
  applied: boolean;
  created: number;
  updated: number;
  errors: number;
  rows: ImportRow[];
};

export const importApi = {
  template: () => download('/admin/importar/plantilla'),
  export: () => download('/admin/importar/exportar'),
  /** Sin `apply` solo devuelve la vista previa; con `apply` guarda las filas válidas. */
  run(file: File, apply: boolean): Promise<ImportResult> {
    const form = new FormData();
    form.append('archivo', file);
    return http.upload(`/admin/importar?aplicar=${apply}`, form);
  },
};
