import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/*
 * Local development against the real server without CORS trouble:
 *   .env.local →  VITE_API_URL=/
 *                 API_PROXY_TARGET=http://87.107.193.52:4083
 * The dev server then passes /api and /media through to that address.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.API_PROXY_TARGET;
  return {
    plugins: [react()],
    css: {
      modules: { localsConvention: 'camelCaseOnly' },
    },
    server: target
      ? {
          proxy: {
            '/api': { target, changeOrigin: true },
            '/media': { target, changeOrigin: true },
          },
        }
      : undefined,
  };
});
