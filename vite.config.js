import { defineConfig } from 'vite';
export default defineConfig({
  base: './', // necessário para empacotar em APK
  server: { host: true, port: 5173 },
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
});
