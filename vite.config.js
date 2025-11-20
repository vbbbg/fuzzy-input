import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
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
                }
            ],
        }),
    ],
    build: {
        outDir: 'build',
        rollupOptions: {
            input: {
                main: 'index.html',
                // We can add other entry points here if needed, e.g. for content scripts if we want to bundle them
                // For now, we are just copying them or assuming they are handled separately.
                // The user has content.js, dropdown-ui.js, fuzzy-search.js. 
                // If we want to bundle them, we should add them here.
                // However, the template example shows background.ts being bundled.
                // Let's stick to just the popup for now to match the current React migration scope, 
                // but we need to make sure the content scripts are available in the build output.
                // I will add them to the static copy for now to ensure they are preserved, 
                // or I should bundle them. 
                // Given the user just asked to "refactor based on template", and the template bundles background,
                // I should probably just ensure the popup works first.
                // But wait, if I build to `build`, and `manifest.json` points to `content.js`, 
                // `content.js` needs to be in `build`.
                // So I should add them to static copy as well.
            },
            output: {
                entryFileNames: 'assets/[name]-[hash].js',
                chunkFileNames: 'assets/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash].[ext]',
            },
        },
    },
});
