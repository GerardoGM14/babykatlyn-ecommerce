const formatter = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function money(amount: number): string {
  // Espacio no separable: "S/" nunca queda solo al final de una línea.
  return `S/ ${formatter.format(amount)}`;
}
