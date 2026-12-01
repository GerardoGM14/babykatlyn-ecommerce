import { describe, expect, it } from 'vitest';
import { ApiError, clientReference } from './api/apiError';
import { avatarUrl } from './lib/avatar';
import { money } from './lib/money';
import { pageItems } from './ui/Pagination';

describe('pageItems (paginación)', () => {
  it('muestra todas las páginas cuando son pocas', () => {
    expect(pageItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('usa "…" alrededor de la página actual cuando son muchas', () => {
    expect(pageItems(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
    expect(pageItems(1, 12)).toEqual([1, 2, 'gap', 12]);
    expect(pageItems(12, 12)).toEqual([1, 'gap', 11, 12]);
  });
});

describe('avatarUrl', () => {
  it('usa el estilo notionists con el id como semilla (no el correo)', () => {
    const url = new URL(avatarUrl('usr_demo_01'));
    expect(url.hostname).toBe('api.dicebear.com');
    expect(url.pathname).toContain('/notionists/');
    expect(url.searchParams.get('seed')).toBe('usr_demo_01');
  });
});

describe('errores de la API', () => {
  it('el código de referencia del cliente sigue el formato KTL', () => {
    expect(clientReference(503)).toMatch(/^KTL-503-[0-9A-F]{4}$/);
  });

  it('ApiError conserva estado, código y referencia', () => {
    const e = new ApiError(404, 'not_found', 'No existe', 'KTL-404-ABCD');
    expect(e).toBeInstanceOf(Error);
    expect([e.status, e.code, e.reference]).toEqual([404, 'not_found', 'KTL-404-ABCD']);
  });
});

describe('money', () => {
  it('formatea en soles', () => {
    expect(money(12.5)).toBe('S/ 12.50');
  });
});
