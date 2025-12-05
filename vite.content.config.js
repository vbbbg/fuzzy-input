import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    build: {
        outDir: 'build',
        emptyOutDir: false, // Do not wipe the output directory
        sourcemap: process.env.SOURCEMAP === 'true',
        rollupOptions: {
            input: {
                content: path.resolve(__dirname, 'src/content/index.js'),
            },
            output: {
                entryFileNames: 'content.js',
                format: 'iife', // Immediately Invoked Function Expression for isolation
                extend: true,
            },
        },
    },
});
