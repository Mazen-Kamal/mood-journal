import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset paths so the build works at any URL prefix (GitHub Pages
// project sites serve from /<repo>/) and from a home-screen install.
export default defineConfig({
    base: './',
    plugins: [react()],
    build: {
        outDir: 'dist',
        assetsDir: '',
        target: 'es2019',
    },
});
