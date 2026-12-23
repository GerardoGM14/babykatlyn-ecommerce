import { http } from '@/shared/api/httpClient';
import { config } from '@/shared/config';
import type { OrderDetail, OrderPage, OrderQuery, OrderStatus } from '../model/types';

export function ordersQueryString(q: OrderQuery): string {
  const params = new URLSearchParams({ pagina: String(q.page), por_pagina: String(q.pageSize) });
  if (q.status) params.set('estado', q.status);
  if (q.search.trim()) params.set('q', q.search.trim());
  return params.toString();
}

const orderPath = (code: string) => `/admin/pedidos/${encodeURIComponent(code)}`;

export const ordersApi = {
  list: (q: OrderQuery) => http.get<OrderPage>(`/admin/pedidos?${ordersQueryString(q)}`),
  get: (code: string) => http.get<OrderDetail>(orderPath(code)),
  update: (code: string, patch: { status?: OrderStatus; adminNote?: string }) => http.patch<OrderDetail>(orderPath(code), patch),
  /** URL de la imagen del voucher (la cookie de sesión la autoriza). */
  voucherUrl: (code: string) => `${config.apiBaseUrl}${orderPath(code)}/voucher`,
};
