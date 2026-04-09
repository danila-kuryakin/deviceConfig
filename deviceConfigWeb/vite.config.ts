import { defineConfig } from 'vite';

export default defineConfig({
    server: {
        port: 5173,
        proxy: {
            '/devices': {
                target: 'http://localhost:8081',
                changeOrigin: true,
            },
            '/configs': {
                target: 'http://localhost:8081',
                changeOrigin: true,
            },
        },
    },
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: false,
        minify: 'terser',
    },
});