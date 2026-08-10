import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — ścieżki względne, dzięki czemu gra działa też w podkatalogu
// (np. https://uzytkownik.github.io/nazwa-repo/).
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
