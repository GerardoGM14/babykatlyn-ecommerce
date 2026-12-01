import { defineConfig } from 'vitest/config';

// Un solo comando corre las pruebas de todos los paquetes (cada uno con su vitest.config.ts).
export default defineConfig({
  test: {
    projects: ['packages/seed', 'tienda', 'admin'],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: './coverage',
      include: ['packages/*/src/**/*.{ts,tsx}', 'tienda/src/**/*.{ts,tsx}', 'admin/src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}', '**/*.d.ts'],
    },
  },
});
