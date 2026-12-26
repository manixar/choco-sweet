import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/*
 * Local development against the real server without CORS trouble:
 *   `npm run dev` alone talks to Django on this computer (http://127.0.0.1:8000).
 *   To change that, put this in .env.local:
 *     API_PROXY_TARGET=http://87.107.193.52:4083   another server
 *     VITE_API_URL=                                demo mode, no backend
 * The dev server passes /api and /media through to that address.
 */
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // local development uses the backend unless .env.local says otherwise
  if (command === 'serve' && env.VITE_API_URL === undefined) process.env.VITE_API_URL = '/';
  const target = env.API_PROXY_TARGET || (command === 'serve' ? 'http://127.0.0.1:8000' : '');
  // «https» stops Django from redirecting local requests when DJANGO_USE_HTTPS is on
  const proxy = { target, changeOrigin: true, headers: { 'X-Forwarded-Proto': 'https' } };
  return {
    plugins: [react()],
    css: {
      modules: { localsConvention: 'camelCaseOnly' },
    },
    server: target
      ? {
          proxy: {
            '/api': proxy,
            '/media': proxy,
          },
        }
      : undefined,
  };
});
