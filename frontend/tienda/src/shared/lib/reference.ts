/** Código que la clienta puede dictar por WhatsApp para ubicar el error en los logs: KTL-404-7F3A. */
export function errorReference(status: number): string {
  const hex = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
  return `KTL-${status}-${hex}`;
}
