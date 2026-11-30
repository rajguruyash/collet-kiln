import { defineConfig } from 'vite';

// Barney (CTO) owns this file.
export default defineConfig({
  server: { host: '127.0.0.1', port: 5199 },
  preview: { host: '127.0.0.1', port: 4199 },
  build: { target: 'es2022', sourcemap: false, assetsInlineLimit: 2048, chunkSizeWarningLimit: 600 }, // three chunk ~555 kB raw / 139 kB gzip
  cacheDir: '.vite-cache'
});
