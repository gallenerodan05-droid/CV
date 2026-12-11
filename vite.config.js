import { defineConfig } from 'vite';

// Relative base: the build works at any GitHub Pages path
// (user.github.io/CV/ or a custom domain) without hard-coding the repo name.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'static',      // keeps Vite's hashed files apart from public/assets (images)
    target: 'es2020',
    chunkSizeWarningLimit: 900
  }
});
