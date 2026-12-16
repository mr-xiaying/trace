import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base: './' keeps asset paths relative so the build can be dropped onto
// GitHub Pages (project sub-path) or any static host without a white screen.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
