import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
// Stamped into every build, so the version a person sees is the version they run.
const buildId =
  process.env.GITHUB_SHA?.slice(0, 7) ||
  process.env.VITE_BUILD_ID ||
  new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_ID__: JSON.stringify(buildId),
  },
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react';
          if (id.includes('/node_modules/firebase/')) return 'vendor-firebase';
          if (id.includes('/node_modules/lucide-react/')) return 'vendor-icons';
        },
      },
    },
  },
});
