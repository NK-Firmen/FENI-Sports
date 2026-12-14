import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { outDir: 'docs', target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 }
});
