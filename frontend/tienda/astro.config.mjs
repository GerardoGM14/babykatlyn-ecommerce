// @ts-check
import node from '@astrojs/node';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// Tienda: páginas renderizadas en el servidor (SEO y vista previa en WhatsApp/Instagram)
// con islas de React solo donde hay interacción (carrusel, bolsa, favoritos, selector mayor/menor).
export default defineConfig({
  output: 'server',
  // Con la navegación sin recarga, la página siguiente se descarga al posar el dedo o el mouse.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  server: { host: true, port: 4321 },
  vite: {
    // Cast: el admin usa Vite 5 y Astro trae Vite 6; los tipos del plugin chocan aunque funciona igual.
    plugins: [/** @type {any} */ (tailwindcss())],
    server: {
      // El admin (otro contenedor) pide las fotos de /demo usando el nombre interno "tienda".
      allowedHosts: ['tienda'],
      // En Docker Desktop (Windows/macOS) los cambios del host no generan eventos: hay que sondear.
      watch: process.env.WATCH_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
      proxy: {
        '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:8000', changeOrigin: true },
      },
    },
  },
});
