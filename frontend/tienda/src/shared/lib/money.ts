const formatter = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 49.9 → "S/ 49.90" */
export function money(amount: number): string {
  // Espacio no separable: "S/" nunca queda solo al final de una línea.
  return `S/ ${formatter.format(amount)}`;
}

/** Montos de las políticas en texto corrido: S/200, S/12.50. */
export function shortMoney(amount: number): string {
  return `S/${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}
