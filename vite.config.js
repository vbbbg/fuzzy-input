import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    viteStaticCopy({
      targets: [
        {
          src: 'public/manifest.json',
          dest: '.',
        },
        {
          src: 'images',
          dest: '.',
        },
        {
          src: '_locales',
          dest: '.',
        },
        {
          src: 'content.js',
          dest: '.',
        },
        {
          src: 'dropdown-ui.js',
          dest: '.',
        },
        {
          src: 'fuzzy-search.js',
          dest: '.',
        },
        {
          src: 'dropdown.css',
          dest: '.',
        },
        {
          src: 'background.js',
          dest: '.',
        },
      ],
    }),
  ],
  build: {
    outDir: 'build',
    sourcemap: process.env.SOURCEMAP === 'true', // 通过环境变量控制
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        settings: path.resolve(__dirname, 'settings.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
