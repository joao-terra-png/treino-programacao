import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// O site é publicado em https://joao-terra-png.github.io/treino-programacao/
const base = '/treino-programacao/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Ícone e manifesto ficam em public/; o plugin só injeta o link e gera o service worker.
      manifest: {
        name: 'Treino de Programação',
        short_name: 'Treino',
        description: 'Trilhas, exercícios e simuladores para Ciência da Computação.',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f7f8fa',
        theme_color: '#2563eb',
        icons: [{ src: 'icone.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // App (HTML/JS/CSS) vai no precache: funciona offline depois da primeira visita.
        globPatterns: ['**/*.{js,css,html,svg,woff2,webmanifest}'],
        globIgnores: ['runtimes/**'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // Pyodide e clang (jsDelivr): URLs com versão fixa => cache primeiro, para sempre.
            urlPattern: ({ url }) => url.hostname === 'cdn.jsdelivr.net',
            handler: 'CacheFirst',
            options: { cacheName: 'cdn-libs', cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 200 } },
          },
          {
            // Ponteiro para a versão atual do runtime de C#: rede primeiro (pega atualizações).
            urlPattern: ({ url }) => url.pathname.endsWith('/runtimes/csharp/current.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'runtime-meta' },
          },
          {
            // Arquivos do .NET ficam numa pasta com hash da versão => cache primeiro.
            urlPattern: ({ url }) => url.pathname.includes('/runtimes/csharp/') && !url.pathname.endsWith('current.json'),
            handler: 'CacheFirst',
            options: { cacheName: 'runtime-csharp', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 400 } },
          },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  // O pedaço do editor (CodeMirror + Lezer) passa de 500 kB; ele só carrega nas páginas com código.
  build: { target: 'es2022', chunkSizeWarningLimit: 600 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
