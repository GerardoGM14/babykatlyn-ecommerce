/** Simula la latencia de la API en los datos de muestra (solo hasta conectar el backend). En pruebas no espera. */
export function mockLatency(ms = 650): Promise<void> {
  if (import.meta.env.MODE === 'test') return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}
