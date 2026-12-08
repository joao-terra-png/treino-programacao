# Treino de Programação

Site estático para treinar as linguagens e disciplinas de Ciência da Computação (UFSCar): trilhas de
Python, C#, C, lógica, AED, Web, Git, AOC e eletrônica, com exercícios corrigidos na hora. Tudo roda no
navegador — inclusive a compilação de C, C++ e C# — e funciona offline depois da primeira visita.

**Site:** https://joao-terra-png.github.io/treino-programacao/

> Em construção, uma fase por vez. Veja [`PROGRESSO.md`](PROGRESSO.md) para o estado atual e
> [`docs/ESPECIFICACAO.md`](docs/ESPECIFICACAO.md) para o plano completo.

## Como rodar

Pré-requisitos: Node.js 24+ e, para o runner de C#, o .NET SDK 10 (`runners/csharp/global.json`).

```bash
npm install
npm run build:csharp   # gera o runtime do C# em public/runtimes/csharp (só precisa repetir se mudar runners/csharp)
npm run dev            # http://localhost:5173/treino-programacao/
```

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm test` | testes (Vitest) |
| `npm run typecheck` | checagem de tipos |
| `npm run build` | build de produção em `dist/` |
| `npm run preview` | serve o `dist/` (com service worker, para testar offline) |

Sem o .NET instalado, o site funciona normalmente; só o C# mostra "runtime não encontrado".

## Deploy

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) roda a cada push na `main`:
typecheck, testes, build do runtime .NET, build do site e publicação no GitHub Pages.
Em pull requests ele só faz build e testes.

Configuração única no GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Execução de código

Cada linguagem roda num Web Worker carregado só quando é usada (`src/runners/`):

| Linguagem | Como | Download (1ª vez) |
|---|---|---|
| Python | [Pyodide](https://pyodide.org) (CPython em WebAssembly), do jsDelivr | ≈ 6 MB |
| C e C++ | [clang/LLD do YoWASP](https://yowasp.org) compilando para WASI, do jsDelivr | ≈ 20 MB |
| C# | .NET 10 WebAssembly + Roslyn, gerado neste repositório (`runners/csharp`) | ≈ 13 MB |

Interface comum: `run(lang, code, stdin, timeoutMs)` → `{ status, stdout, stderr, timeMs }`.
Laço infinito: o worker é encerrado no tempo limite e recriado na próxima execução.
A página `#/laboratorio` testa e mede os runners. Detalhes e decisões em [`CLAUDE.md`](CLAUDE.md).

## Adicionar conteúdo

O conteúdo (teoria em Markdown estendido e exercícios em JSON validados por schema zod) fica em `content/`
e chega na Fase 1. Esta seção vai trazer o schema documentado com um exemplo completo.

## Licenças das bibliotecas

| Biblioteca | Uso | Licença |
|---|---|---|
| React, React DOM, React Router | interface | MIT |
| Vite, @vitejs/plugin-react, Vitest | build e testes | MIT |
| vite-plugin-pwa, Workbox | service worker | MIT |
| TypeScript | linguagem | Apache-2.0 |
| Pyodide | runner de Python | MPL-2.0 (CPython: PSF) |
| @yowasp/clang (LLVM/Clang/LLD, wasi-libc, libc++) | runner de C/C++ | ISC (empacotamento); Apache-2.0 com exceção LLVM |
| @bjorn3/browser_wasi_shim | WASI para os programas em C/C++ | MIT ou Apache-2.0 |
| .NET runtime (WebAssembly) | runner de C# | MIT |
| Roslyn (Microsoft.CodeAnalysis.CSharp) | compilador de C# | MIT |
