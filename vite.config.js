import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// One Vite project: the launcher plus one page per game. Shared code lives in
// shared/, baked sprites and sounds in public/.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: {
        launcher: resolve(import.meta.dirname, 'index.html'),
        'plank-runner': resolve(import.meta.dirname, 'plank-runner/index.html'),
        'rounding-rails': resolve(import.meta.dirname, 'rounding-rails/index.html'),
        'pogo-canyon': resolve(import.meta.dirname, 'pogo-canyon/index.html'),
        'deep-dive': resolve(import.meta.dirname, 'deep-dive/index.html'),
        'garden-blocks': resolve(import.meta.dirname, 'garden-blocks/index.html'),
      },
    },
  },
});
