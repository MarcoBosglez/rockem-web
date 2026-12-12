import { defineConfig } from 'vite';

export default defineConfig({
  // relative paths, so the build works on GitHub Pages (/rockem-web/) or inside an iframe
  base: './',
  build: { chunkSizeWarningLimit: 800 }, // three.js on its own is ~550 kB
});
