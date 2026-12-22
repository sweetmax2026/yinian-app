import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const base = mode === 'pages' ? '/yinian-app/' : '/';

  return {
    base,
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{ name: 'lunar-calendar', test: /[/\\]lunar-javascript[/\\]/ }],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        manifest: {
          id: base,
          name: '一念 · 日常修心',
          short_name: '一念',
          description: '止观、读经与日常觉察',
          lang: 'zh-CN',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#F7F5F0',
          theme_color: '#F7F5F0',
          icons: [
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{html,js,css,svg,png,mp3}', 'data/scriptures/catalog.json'],
          runtimeCaching: [{
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/data\/scriptures\/[^/]+\.json$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'yinian-scriptures', cacheableResponse: { statuses: [200] } },
          }],
        },
      }),
    ],
  };
});
