import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.BACKEND_PROXY_URL || 'http://localhost:5000';
  return {
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0', port: 5173,
    proxy: {
      '/api': { target: backend, changeOrigin: true },
      '/s/': { target: backend, changeOrigin: true, rewrite: (path) => path.replace(/^\/s\//, '/') },
    },
  },
  };
});
