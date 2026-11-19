import { useCallback, useEffect, useState } from 'react';
import { productsApi } from '../api/productsApi';
import type { AdminProduct, Page, ProductQuery } from '../model/types';

/** Carga una página de productos; vuelve a pedirla cuando cambia la consulta o se llama a `reload`. */
export function useProducts(query: ProductQuery) {
  const [data, setData] = useState<Page<AdminProduct> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const { page, pageSize, search, category, status } = query;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    productsApi
      .list({ page, pageSize, search, category, status })
      .then((res) => !cancelled && setData(res))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'No pudimos cargar los productos.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, search, category, status, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data, loading, error, reload, setData };
}
