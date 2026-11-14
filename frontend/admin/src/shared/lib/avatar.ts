/**
 * Avatar ilustrado de DiceBear (estilo "notionists").
 * La semilla es el id interno del usuario, no su correo: no enviamos datos personales a un tercero.
 */
export function avatarUrl(seed: string): string {
  const params = new URLSearchParams({ seed, backgroundColor: 'f4dedd', radius: '50' });
  return `https://api.dicebear.com/9.x/notionists/svg?${params.toString()}`;
}
