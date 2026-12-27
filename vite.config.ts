import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/Editor/shared'),
      '@shell': resolve(__dirname, 'src/Editor/shell'),
      '@admin': resolve(__dirname, 'src/Admin'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: {
        admin: resolve(__dirname, 'src/Admin/main.tsx'),
        'global-styles': resolve(__dirname, 'src/GlobalStyles/main.tsx'),
        'editor-shell': resolve(__dirname, 'src/Editor/shell/main.tsx'),
        'gsap-runtime': resolve(__dirname, 'src/Frontend/gsap-runtime.ts'),
        interactive: resolve(__dirname, 'src/Frontend/interactive.ts'),
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/Editor/**/*.test.{ts,tsx}'],
  },
});
