import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// O site é publicado em https://joao-terra-png.github.io/treino-programacao/
const base = '/treino-programacao/';

/**
 * `virtual:indice-conteudo`: títulos e ids de trilhas, tópicos, exercícios e problemas, lidos no build.
 * A busca, o mapa, a barra de tarefas e a lateral usam isto sem baixar os exercicios.json (que têm os testes).
 */
function indiceConteudo(): Plugin {
  const ID = 'virtual:indice-conteudo';
  const lerJson = (f: string) => JSON.parse(readFileSync(f, 'utf-8'));
  return {
    name: 'indice-conteudo',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return;
      const arquivos = readdirSync('content', { recursive: true, encoding: 'utf-8' }).map((f) => f.replaceAll('\\', '/'));
      const trilhas: Record<string, unknown> = {};
      for (const f of arquivos.filter((f) => f.endsWith('/trilha.json'))) {
        const pasta = f.slice(0, -'/trilha.json'.length);
        const t = lerJson(join('content', f));
        this.addWatchFile(resolve('content', f));
        trilhas[pasta.slice(pasta.lastIndexOf('/') + 1)] = {
          titulo: t.titulo,
          topicos: t.topicos.map((tp: { pasta: string; titulo: string }) => {
            const ex = join('content', pasta, tp.pasta, 'exercicios.json');
            let exercicios: [string, string][] = [];
            try {
              exercicios = lerJson(ex).exercicios.map((e: { id: string; titulo: string }) => [e.id, e.titulo]);
              this.addWatchFile(resolve(ex));
            } catch { /* tópico sem exercícios */ }
            return { id: tp.pasta.replace(/^\d+-/, ''), titulo: tp.titulo, exercicios };
          }),
        };
      }
      const problemas = lerJson('content/problemas/problemas.json').exercicios
        .map((e: { id: string; titulo: string; tags?: string[] }) => [e.id, e.titulo, e.tags?.[0] ?? '']);
      this.addWatchFile(resolve('content/problemas/problemas.json'));
      return `export default ${JSON.stringify({ trilhas, problemas })};`;
    },
  };
}

export default defineConfig({
  base,
  plugins: [
    indiceConteudo(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Ícone e manifesto ficam em public/; o plugin só injeta o link e gera o service worker.
      manifest: {
        name: 'Linha de Código',
        short_name: 'Linha de Código',
        description: 'Treino de programação: trilhas, exercícios e simuladores para Ciência da Computação.',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#0a3d7c',
        theme_color: '#1b5aa6',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      },
      workbox: {
        // App (HTML/JS/CSS) vai no precache: funciona offline depois da primeira visita.
        // Ícones e miniaturas dos papéis de parede também; as fotos inteiras só quando o aluno escolhe uma.
        globPatterns: ['**/*.{js,css,html,svg,woff2,webmanifest,png}', 'icones/*.webp', 'fundos/mini/*.webp'],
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
            // Papéis de parede: só o escolhido é baixado, e fica guardado para funcionar offline.
            urlPattern: ({ url }) => url.pathname.includes('/fundos/') && !url.pathname.includes('/mini/'),
            handler: 'CacheFirst',
            options: { cacheName: 'papeis-de-parede', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 20 } },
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
