import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Build wyłącznie podstrony z grą (GitHub Pages).
 * Landing page NIE trafia do tego katalogu — publikujemy sam katalog dist-gra.
 *
 * base: './' — ścieżki względne, dzięki czemu strona działa również
 * w podkatalogu, np. https://<user>.github.io/MentalnyOdblok/
 */
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist-gra',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'gra.html'),
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
