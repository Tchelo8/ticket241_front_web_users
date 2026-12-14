/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      // Port fixe (scripts de démarrage, liste CORS de la gateway). strictPort : si 5173 est déjà pris,
      // Vite s'arrête au lieu de changer de port en silence.
      port: 5173,
      strictPort: true,
      // En dev, « /api/… » est relayé vers la Gateway (les services n'ont pas de CORS).
      proxy: {
        '/api': { target: env.VITE_API_PROXY || 'http://localhost:8080', changeOrigin: true },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      css: { modules: { classNameStrategy: 'non-scoped' } },
    },
  };
});
