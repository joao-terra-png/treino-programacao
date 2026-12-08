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
src/pages/                    → páginas (Inicio, Trilha, Topico, Exercicio, Problemas, Problema, Estatisticas, Historico, Laboratorio)
src/components/               → componentes pequenos e reutilizáveis (Markdown, useExecucao, …)
src/conteudo/                 → schema zod, parser da teoria, comparador, correção, carregamento
src/teoria/                   → blocos interativos da teoria (executar, preveja, quiz, lacuna)
src/exercicio/                → TelaExercicio (tela comum de trilhas e problemas), modelos de código, resultado, dicas e solução
src/estatisticas/             → calendário, "Revisar hoje", seus dados (backup/zip) e formatação dos números
src/editor/                   → CodeMirror 6 (Editor.tsx), realce estático (realce.ts) e linguagens (linguagens.ts)
src/dados/                    → Dexie (db.ts); funções puras: progresso.ts, estatisticas.ts, backup.ts (mesclar, zip das
                                soluções), zip.ts (escritor de zip), rotas.ts; ler-backup.ts (zod, só carregado ao importar)
src/styles/tokens.css         → design tokens (CSS variables) dos temas claro/escuro (aero na Fase 7)
src/runners/                  → execução de código (ver abaixo)
runners/csharp/               → projeto .NET (Roslyn em WebAssembly) do runner de C#
scripts/build-csharp.mjs      → gera public/runtimes/csharp/<hash>/ (não versionado)
scripts/validar-conteudo.mjs  → roda as soluções de referência e os blocos da teoria (Pyodide e .NET WASM no Node)
scripts/csharp-worker.mjs     → worker_thread do validador que carrega o runtime de C# do site
content/                      → conteúdo (formato documentado no README, "Adicionar conteúdo"); problemas em content/problemas/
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
  Compilar e executar ficam em `clang-nucleo.ts` (sem DOM, usado também pelo validador); o worker guarda o
  último módulo compilado, então um envio compila uma vez só para todos os casos.
- `csharp.worker.ts` — .NET 10 WebAssembly com Roslyn (`runners/csharp/Runner.cs`, métodos
  `[JSExport] Compile/Execute/Warmup` e `[JSImport] output`). A conversão do JSON do .NET para o
  resultado comum fica em `csharp-nucleo.ts` (sem DOM: usada também pelo validador e testada).
  Se o runtime morre (pilha estourada é fatal no .NET WASM), o worker responde com `reiniciar: true`
  e o host recria o worker.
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
   - **PDB com a árvore sem caminho**: para árvores *com* caminho o Roslyn calcula o checksum do
     documento com `Task.Run` + espera bloqueante, impossível no WASM de thread única ("Cannot wait on
     monitors"). Com `path: ""` isso não acontece; lemos o PDB portátil e mapeamos *IL offset* →
     linha pelos *sequence points* de cada método (`StackFrame.GetILOffset` + `MetadataToken`).
     Limitação: o interpretador omite o quadro quando a exceção é na última instrução do método.
   - **Mensagens do compilador em pt-BR**: as satélites `Microsoft.CodeAnalysis[.CSharp].resources.dll`
     (pt-BR) vão como recurso embutido e o `AssemblyLoadContext.Default.Resolving` as entrega
     (com `<Reference>` o publish não as copia). `CurrentUICulture` = pt-BR; a cultura de formatação
     continua invariante (`InvariantGlobalization`, ponto decimal). `UseSystemResourceKeys=false`
     (mensagens de exceção reais, em inglês; o runner acrescenta uma explicação em português).
   - **Trimming parcial** (`TrimMode=partial`) com `TrimmerRootAssembly` para tudo que o código do aluno
     pode usar (CoreLib, Runtime, Console, Collections, Linq, Memory, Numerics, Regex…): 24 MB em vez de 34 MB.
     Se o aluno precisar de uma API de um assembly cortado, acrescente-o à lista (e às `RefAsm`).
   - Compilação em cache (mesmo código → mesma imagem); cada execução faz um `Assembly.Load` novo,
     então campos `static` voltam ao valor inicial a cada caso de teste.
   - Em *top-level statements* os métodos são funções locais: **não aceitam sobrecarga** (o conteúdo
     usa uma `static class` quando precisa).
   - Os arquivos ficam em `runtimes/csharp/<hash do código do runner>/` (cache primeiro é seguro)
     e `current.json` aponta a versão (rede primeiro). O build limpa `bin/obj` porque o cache
     incremental de webcil não percebe troca de DLL por uma mais antiga.
   - O `dotnet.js` sobrescreve `self.onmessage` dentro de um worker: os workers usam
     `addEventListener('message')`.
5. **Saída** em pedaços para a página (Python/C via `OutputBuffer`; C# chama `output()` a cada
   quebra de linha), limitada a 1 MB.
6. **HashRouter** e `base: '/treino-programacao/'` no Vite.
7. **Dexie** guarda `submissoes`, `progresso`, `rascunhos`, `teoria` (vista) e `estado` (último lugar).
   As regras do progresso são funções puras em `src/dados/progresso.ts` (testadas); `db.ts` só persiste.
   Booleanos não viram índice no IndexedDB: filtre em memória.
8. **Conteúdo**: `trilha.json` (ordem dos tópicos) + por tópico `teoria.md` e `exercicios.json`.
   Textos longos em JSON aceitam lista de linhas. A teoria usa blocos `:::tipo … :::` lidos por
   `src/conteudo/teoria.ts` (sem dependências: o mesmo parser roda no navegador e no validador).
   O Markdown vira HTML com `marked` sem sanitizar: o conteúdo é nosso e passa por PR.
9. **Validador no Node** importa `src/conteudo/*.ts` direto (remoção de tipos nativa do Node), por isso
   os imports *entre* esses arquivos levam `.ts` (`allowImportingTsExtensions`). Python roda no pacote
   npm `pyodide` (versão fixa) com o **mesmo harness** do worker (`src/runners/python-harness.ts`).
   Não há timeout real para Python no Node: o passo do CI tem `timeout-minutes`.
   **C# roda o mesmo runtime WebAssembly do site** (`public/runtimes/csharp/`, o `dotnet.js` funciona no
   Node sem mudanças) num `worker_thread`, com timeout de verdade e recriação depois de timeout ou
   `reiniciar`. Preferido ao SDK `dotnet` por fidelidade (mesmas mensagens, cultura e limites do aluno).
   Por isso o CI faz `build:csharp` antes de `validar-conteudo`.
10. **Correção** (`corrigir`) recebe a função de execução: o navegador passa o `run` dos runners e o
    validador passa o Pyodide do Node. Para no primeiro erro de compilação ou tempo esgotado.
    Comparação tolerante só a espaços no fim das linhas, `\r\n` e quebras de linha finais.
11. **`WorkerHost.run` enfileira** as execuções (vários blocos da teoria podem pedir ao mesmo tempo).
12. **Editor**: `basicSetup` do CodeMirror + Tab indenta (4 espaços em Python) + Ctrl+Enter / Ctrl+Shift+Enter
    com `Prec.highest`. Cores pelas classes `tok-*` do `classHighlighter`, estilizadas por tokens CSS, iguais
    no editor e no código estático. Python usa o pacote Lezer; C#, C e C++ usam o modo `clike` do
    `@codemirror/legacy-modes` (`src/editor/linguagens.ts`, palavras-chave e tipos do C# moderno), que
    também funciona com `highlightCode`. Editor e páginas com código são `lazy`; a tela inicial usa só
    `src/conteudo/indice.ts` (sem zod) para manter o pedaço principal leve.
13. **Errar não revela a resposta**: nos blocos da teoria (preveja, quiz, lacuna) o aluno só fica sabendo
    que errou e pode tentar de novo; a resposta e a explicação aparecem ao acertar ou quando ele pede
    ("Revelar resposta"). Mesmo espírito das dicas progressivas dos exercícios.
14. **Problemas gerais = trilha virtual `problemas`** (sem `trilha.json`): um arquivo
    `content/problemas/problemas.json`, rota `#/problemas/:id`; nas submissões e no progresso a trilha é
    `problemas` e o tópico é a **primeira tag**. Todos aceitam as quatro linguagens (o validador exige); a tela do
    exercício mostra o seletor quando há mais de uma, com rascunho por linguagem e a última escolhida como preferida
    (`estado.linguagemPreferida`). Tags numa lista fechada (`TAGS` em `schema.ts`).
15. **Estatísticas só a partir das submissões** (`src/dados/estatisticas.ts`, puro e testado), recalculadas a cada
    visita (são poucas mil linhas). "Revisar hoje": não resolvidos primeiro, depois caixas de Leitner
    (`INTERVALOS` = 1, 3, 7, 16, 35, 75 dias): acertar na data da revisão (ou depois) sobe uma caixa, acertar antes não
    conta, errar volta para a primeira. A caixa do primeiro acerto depende de dicas, solução vista e número de envios.
16. **Backup**: JSON com `formato`/`versao` (`src/dados/backup.ts`). Mesclar junta as submissões sem repetir
    (chave `exercicioId|linguagem|criadoEm`, ids do arquivo descartados) e o progresso junta os dois lados (resolvido se algum resolveu; tentativas até resolver recontadas pelas submissões);
    substituir apaga tudo numa transação. O schema zod do backup fica em `ler-backup.ts`, importado só pela página de
    estatísticas: **zod não pode entrar no pedaço principal** (a tela inicial importa `db.ts`).
17. **Zip próprio** (`src/dados/zip.ts`, método STORE + CRC32, nomes UTF-8): ~60 linhas no lugar de uma dependência.
18. **Validador com C/C++**: o pacote npm `@yowasp/clang` com a **mesma versão** da URL do worker
    (`CLANG_VERSION` em `clang-nucleo.ts`; um teste compara com o `package.json`) e as mesmas flags.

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
