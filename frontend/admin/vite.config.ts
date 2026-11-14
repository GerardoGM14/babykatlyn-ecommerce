import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// El admin vive bajo /admin (mismo dominio que la tienda; nginx lo sirve en producción).
export default defineConfig({
  base: '/admin/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    host: true,
    port: 5174,
    // En Docker Desktop (Windows/macOS) los cambios del host no generan eventos: hay que sondear.
    watch: process.env.WATCH_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      '/api': { target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:8000', changeOrigin: true },
      // Fotos de muestra servidas por la tienda (en producción comparten dominio).
      '/demo': { target: process.env.VITE_TIENDA_TARGET ?? 'http://localhost:4321', changeOrigin: true },
      '/catalogo': { target: process.env.VITE_TIENDA_TARGET ?? 'http://localhost:4321', changeOrigin: true },
    },
  },
});
