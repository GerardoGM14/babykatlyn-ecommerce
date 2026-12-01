import { describe, expect, it } from 'vitest';
import { whatsappLink } from './config';
import { money } from './lib/money';
import { errorReference } from './lib/reference';

describe('money', () => {
  it('formatea en soles con dos decimales y espacio no separable', () => {
    expect(money(49.9)).toBe('S/ 49.90');
    expect(money(1250)).toBe('S/ 1,250.00');
  });
});

describe('errorReference', () => {
  it('genera el código KTL-<estado>-<4 hex>', () => {
    expect(errorReference(404)).toMatch(/^KTL-404-[0-9A-F]{4}$/);
  });
});

describe('whatsappLink', () => {
  it('codifica el mensaje en la URL', () => {
    const url = whatsappLink('Hola, quiero el vestido "Rosa" & talla 2');
    expect(url).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(decodeURIComponent(url.split('text=')[1]!)).toBe('Hola, quiero el vestido "Rosa" & talla 2');
  });

  it('sin mensaje solo abre el chat', () => {
    expect(whatsappLink()).toMatch(/^https:\/\/wa\.me\/\d+$/);
  });
});
