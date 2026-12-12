import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Keep shared loading helpers out of the deferred 3D bundle.
          if (id.includes('vite/preload-helper')) return 'react';
          if (/\/node_modules\/(react|react-dom|scheduler|zustand)\//.test(id)) return 'react';
          if (/\/node_modules\/(three|@react-three)\//.test(id)) return 'three';
        },
      },
    },
  },
});
