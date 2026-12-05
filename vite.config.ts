import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: '/',
  publicDir: 'public',
  server: {
    port: 3000,
    strictPort: true,
    hmr: {
      host: 'localhost',
    },
  },
  plugins: [],
  optimizeDeps: {
    include: ['three', '@dimforge/rapier3d-compat'],
  },
  build: {
    outDir: 'dist',
    assetsDir: './assets',
    rollupOptions: {
      input: './src/index.html',
    },
  },
});
