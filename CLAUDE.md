# CLAUDE.md — Treino de Programação

> **Antes de começar qualquer sessão:** leia `docs/ESPECIFICACAO.md` (o pedido original, na íntegra)
> e `PROGRESSO.md` (o que já foi feito, a fase atual e as pendências). Faça **uma fase por sessão**;
> ao terminar, atualize o `PROGRESSO.md`, faça commit, abra um pull request e explique como testar.
> Se uma decisão da especificação se mostrar inviável, pare, explique e proponha alternativas.

## Visão geral

Site estático (GitHub Pages) para treinar as disciplinas de Ciência da Computação da UFSCar:
trilhas por linguagem, problemas gerais, lógica, AED, Web, Git, AOC, eletrônica/Arduino/robótica e
estatísticas. Interface toda em português do Brasil. Tudo roda no navegador (sem backend, sem login)
e funciona offline depois da primeira visita.

Publicado em: https://joao-terra-png.github.io/treino-programacao/

## Arquitetura

```
index.html, src/main.tsx      → React 19 + HashRouter (o Pages não reescreve rotas)
src/App.tsx                   → layout e rotas
src/pages/                    → páginas (Inicio, Laboratorio, …)
src/components/               → componentes pequenos e reutilizáveis
src/styles/tokens.css         → design tokens (CSS variables) dos temas claro/escuro (aero na Fase 7)
src/runners/                  → execução de código (ver abaixo)
runners/csharp/               → projeto .NET (Roslyn em WebAssembly) do runner de C#
scripts/build-csharp.mjs      → gera public/runtimes/csharp/<hash>/ (não versionado)
content/                      → conteúdo (teoria/exercícios) — começa na Fase 1
.github/workflows/deploy.yml  → CI: typecheck, testes, build do .NET e do site, deploy no Pages
```

### Runners (`src/runners/`)

Interface comum: `run(lang, code, stdin, timeoutMs) → { status, stdout, stderr, timeMs, compileMs?, diagnostics? }`
com `status` ∈ `ok | compile_error | runtime_error | timeout`.

- `host.ts` — `WorkerHost`: um Web Worker por runtime, carregado sob demanda. O timeout só começa
  quando o worker avisa `running` (depois de carregar e compilar). Estourou → `worker.terminate()`
  e o próximo `run` cria outro worker (o runtime volta do cache).
- `worker-utils.ts` — protocolo (`init`/`run` → `progress`/`ready`/`running`/`output`/`result`),
  `OutputBuffer` (corta em 1 MB e manda pedaços durante a execução, para mostrar a saída parcial
  num timeout).
- `python.worker.ts` — Pyodide do jsDelivr. Um "harness" em Python compila como `main.py`,
  redireciona `sys.stdin` para um `StringIO`, filtra o traceback para só mostrar `main.py` e
  devolve linha/coluna do erro.
- `clang.worker.ts` — clang/LLD do YoWASP (jsDelivr) compilando para `wasm32-wasi`; o programa
  roda no mesmo worker com `@bjorn3/browser_wasi_shim` (stdin, stdout, stderr e um diretório `/`
  em memória para arquivos).
- `csharp.worker.ts` — .NET 10 WebAssembly com Roslyn (`runners/csharp/Runner.cs`, métodos
  `[JSExport] Compile/Execute/Warmup` e `[JSImport] output`).
- `diagnostics.ts` — leitura das mensagens do clang e tradução dos traps do WebAssembly.
- `globalThis.__treinoRun` — gancho de depuração/testes no navegador (mesma assinatura de `run`).

## Decisões tomadas

1. **Pyodide e clang vêm do jsDelivr** com versão fixa na URL (como o simulador DE0-CV faz com o
   Yosys) e o service worker guarda com *cache first*. Não empacotamos esses ~120 MB no site.
2. **Service worker via `vite-plugin-pwa` (Workbox)**, com a mesma estratégia do simulador
   (app em precache; bibliotecas versionadas com cache primeiro). Escrito à mão não daria para
   listar os arquivos com hash que o Vite gera.
3. **C/C++: `@yowasp/clang` (LLVM 22)**. Flags: `-O1 -Wall -fsanitize=undefined
   -fsanitize-trap=undefined -Wl,-z,stack-size=8388608 -Wl,--stack-first`; C17 e C++20.
   - O UBSan em modo *trap* (sem runtime) detecta ponteiro nulo, índice fora de vetor,
     overflow com sinal e divisão por zero; o programa para com `unreachable`, que explicamos em
     português e com o nome da função.
   - `--stack-first` faz recursão infinita estourar para fora da memória (trap) em vez de
     corromper globais.
   - **C++ sem exceções** (`-fno-exceptions`): o libc++ do YoWASP não tem suporte; `try/throw`
     dão erro de compilação.
   - TinyCC não foi necessário.
4. **C#: .NET 10 WASM + Roslyn 5.12, mas o build `netstandard2.0` do Roslyn.** O build `net10.0`
   chama `Volatile.ReadBarrier()`, um intrínseco novo que o interpretador do Mono WASM 10.0.11 não
   reconhece (recursão infinita → `StackOverflowException`). Rever quando o runtime for atualizado.
   - Referências de metadados: *reference assemblies* do targeting pack embutidas como recursos
     (o Roslyn não lê webcil).
   - **Sem PDB**: o Roslyn calcula o checksum do PDB com `Task.Run` + espera bloqueante, o que é
     impossível no WASM de thread única ("Cannot wait on monitors"). Exceções saem sem número de linha.
   - Sem trimming (o código do aluno pode usar qualquer API), cultura invariante,
     `UseSystemResourceKeys=false` (mensagens de exceção reais).
   - Os arquivos ficam em `runtimes/csharp/<hash do código do runner>/` (cache primeiro é seguro)
     e `current.json` aponta a versão (rede primeiro). O build limpa `bin/obj` porque o cache
     incremental de webcil não percebe troca de DLL por uma mais antiga.
   - O `dotnet.js` sobrescreve `self.onmessage` dentro de um worker: os workers usam
     `addEventListener('message')`.
5. **Saída** em pedaços para a página (Python/C via `OutputBuffer`; C# chama `output()` a cada
   quebra de linha), limitada a 1 MB.
6. **HashRouter** e `base: '/treino-programacao/'` no Vite.
7. **Dexie** entra quando houver dado para guardar (Fase 1); nada de dependência antes de usar.

## Convenções

- Interface, comentários, mensagens de commit e documentação em **português do Brasil**.
  Nomes de componentes/páginas em português (`Inicio`, `Laboratorio`); APIs internas que a
  especificação definiu em inglês (`run`, `status`, `stdout`) ficam como estão.
- TypeScript estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` desligado).
- Componentes pequenos; cores e medidas só por tokens de `src/styles/tokens.css`.
- Testes Vitest ao lado do código (`*.test.ts`); `npm test` e `npm run typecheck` precisam passar.
- Comentários curtos explicando o *porquê* das decisões importantes.
- Nada de chaves/segredos no repositório (a chave do Judge0 da Fase 19 fica só no localStorage).
- Branch por fase (`fase-N-...`), PR para a `main`; o deploy acontece no merge.
