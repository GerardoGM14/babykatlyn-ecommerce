/** Simula la latencia de la API en los datos de muestra (solo hasta conectar el backend). */
export function mockLatency(ms = 650): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
