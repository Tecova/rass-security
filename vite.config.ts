import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Client bundle goes to dist/ (Vercel serves that folder). Code and styles go in dist/static/
// so they never mix with the photos in dist/assets/.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: { outDir: 'dist', assetsDir: 'static', emptyOutDir: true },
});
