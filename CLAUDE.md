# CLAUDE.md — Linha de Código (treino de programação)

> **Antes de começar qualquer sessão:** leia `docs/ESPECIFICACAO.md` (o pedido original, na íntegra)
> e `PROGRESSO.md` (o que já foi feito, a fase atual e as pendências). Faça **uma fase por sessão**;
> ao terminar, atualize o `PROGRESSO.md`, faça commit, abra um pull request e explique como testar.
> Se uma decisão da especificação se mostrar inviável, pare, explique e proponha alternativas.

## Visão geral

**Linha de Código**: site estático (GitHub Pages) para treinar as disciplinas de Ciência da Computação da UFSCar:
trilhas por linguagem, problemas gerais, lógica, AED, Web, Git, AOC, eletrônica/Arduino/robótica e
estatísticas. Interface toda em português do Brasil. Tudo roda no navegador (sem backend, sem login)
e funciona offline depois da primeira visita.

Publicado em: https://joao-terra-png.github.io/treino-programacao/

## Arquitetura

```
index.html, src/main.tsx      → React 19 + HashRouter (o Pages não reescreve rotas)
src/App.tsx                   → rotas dentro da Moldura
src/moldura/                  → a "área de trabalho" (Fase 7): Moldura (janela de vidro, caminho, conteúdo que rola), Lateral
                                (contextual), Tarefas (barra de tarefas e doca do celular), Busca (Ctrl+K), Gadgets, Avisos +
                                notificacoes.ts (balões e sons), caminho.ts (rota → migalhas), progresso.ts, visual.tsx (Icone, Sigla, Logo)
src/inicio/MapaLinhas.tsx     → mapa de metrô das trilhas (tela inicial) e a lista do celular; layout-mapa.ts (fileiras e baldeações, puro e testado)
src/config.ts                 → preferências no localStorage (tema, papel de parede, sons, editor, mudo do player) e useConfig
src/sons/                     → sons sintetizados com Web Audio (sem arquivos)
src/pages/                    → páginas (Inicio, Trilha, Topico, Exercicio, Problemas, Problema, Estatisticas, Historico, Laboratorio, Visualizacoes, Configuracoes,
                                GuiaGit: terminal livre + cola; SimuladorRiscv: #/riscv com simulador, decodificador e cola;
                                Processador: #/processador com caminho de dados, pipeline, cache e desempenho)
src/components/               → componentes pequenos e reutilizáveis (Markdown, useExecucao, …)
src/conteudo/                 → schema zod, parser da teoria, comparador, correção (+ correcao-dom.ts, correcao-sql.ts), carregamento; indice-conteudo.ts (títulos
                                e busca a partir do módulo `virtual:indice-conteudo`, gerado no vite.config.ts); arquivos.ts (pacotes de vários arquivos)
src/teoria/                   → blocos interativos da teoria (executar, preveja, quiz, lacuna; BlocosLogica; BlocosAnalise:
                                complexidade, teorema-mestre, medicao, corrida); BlocoWeb (HTML com prévia); BlocoTerminal (Git);
                                BlocosAoc (riscv, decodificador, karnaugh, circuito, fsm, bases, ieee754, bytes); BlocoOrganizacao (datapath,
                                pipeline, cache, desempenho, em src/organizacao/Blocos.tsx); BlocoPlaca (SystemVerilog
                                na placa do simulador DE0-CV); PainelTopico
                                ("Nesta página" e "Minhas notas")
src/exercicio/                → TelaExercicio (tela comum de trilhas e problemas), TelaWeb (correção pelo DOM, com prévia),
                                TelaSql (consulta, tabelas do banco no enunciado), ModulosProntos, TelaTabela (teste de mesa e tabela-verdade),
                                TelaEstado ("qual o estado depois do passo X?") e TelaSimulacao (correção "simulacao"), as duas sobre
                                TelaPerguntas, TelaGit (terminal; correção pelo estado do repositório),
                                TelaAoc (riscv, expressao, circuito, fsm), TelaVerilog (vetores no simulador DE0-CV, abas Enunciado/Código/Placa),
                                modelos de código, resultado, dicas e solução
src/git/                      → Guia de Git: fs-memoria.ts (sistema de arquivos em memória), sessao.ts (shell simulado), git.ts
                                (comandos sobre o isomorphic-git, saída em português), diff.ts, grafo.ts (leitura e layout do
                                grafo), rodar.ts (scripts "bash -e", preparação), verificar.ts (ajudantes da correção "git"),
                                cola.ts (cola de comandos), Terminal.tsx (tela, nano, painel com grafo/remoto/arquivos)
src/riscv/                    → simulador RISC-V: vendor/ (rvasm.js e rvdis.js do simulador DE0-CV, cópias idênticas; LEIAME.md),
                                montador.ts (criarFerramentas: extensão M, rótulos, LAYOUT e ES), cpu.ts (Maquina RV32IM, ecalls,
                                histórico para voltar), nucleo.ts (executarRiscv, preparação "nome = valor", conferir), correcao.ts,
                                formato.ts (campos da instrução), instrucoes.ts (cola), Simulador.tsx, Decodificador.tsx
src/de0/                      → simulador DE0-CV: link.ts (links "#p="), cliente.ts (SimuladorDe0: postMessage do modo embutido),
                                PlacaDe0.tsx (iframe), correcao.ts (vetores → resultado comum, puro), lab.ts (.zip do lab com o qsf dos labs,
                                DE0_CV.qsf), soc/ (processador RV32I de ciclo único do site + memória + E/S dos labs), processador.ts
                                (projeto do botão "Processador da placa"), processador-testes.ts (comparação com a CPU do site)
src/organizacao/              → processador por dentro (AOC parte 3), puro e testado: rastro.ts (o programa na CPU do site, instrução
                                por instrução), datapath.ts (sinais e fios do monociclo), pipeline.ts (5 estágios, forwarding,
                                predição, multiciclo), cache.ts, desempenho.ts, perguntas.ts (respostas da correção "simulacao");
                                Ferramentas.tsx (CaminhoDeDados, DiagramaPipeline, SimuladorCache, Desempenho), DesenhoDatapath.tsx
                                (SVG), Blocos.tsx (blocos da teoria e painel do exercício); estilos em src/styles/processador.css
src/eletronica/               → circuitos elétricos (Fase 15), puros e testados: circuito.ts (formato em texto, valores com prefixo),
                                mna.ts (análise nodal modificada: DC e transitório RC/RL, diodo/LED/NPN por partes), medidas.ts
                                (pedidos "I(LED1) mA", correção "medidas", campos da "simulacao"), cores.ts (código de cores, E12),
                                protoboard.ts; EditorEletrico.tsx (editor e simulação ao vivo), Blocos.tsx (blocos da teoria e painéis
                                do exercício); página #/circuitos (src/pages/Circuitos.tsx); estilos em src/styles/eletronica.css
src/arduino/                  → Arduino (Fase 16): c/ (Arduino.h, Servo.h, LiquidCrystal.h e nucleo.cpp: a API em C++ chamando
                                imports "arduino"), sketch.ts (protótipos como a IDE, #line), placa.ts (a placa simulada: pinos, PWM,
                                ADC, serial, interrupções, servo, LCD, tom, ultrassom; relógio simulado ou ao vivo), roteiro.ts
                                (entradas com hora), executar.ts (compilar e rodar no modo rápido), correcao.ts (linhas do tempo),
                                componentes.ts, estado.ts, aovivo.worker.ts (modo ao vivo com JSPI), useArduino.ts, PlacaArduino.tsx
                                (@wokwi/elements), MonitorSerial.tsx (monitor e plotter), SerialReal.tsx (Web Serial),
                                SimuladorArduino.tsx, Blocos.tsx; página #/arduino (src/pages/Arduino.tsx); estilos em src/styles/arduino.css
src/robotica/                 → robô (Fase 17), puro e testado: arena.ts (formato em texto, objetivos, geometria), mundo.ts (tração
                                diferencial, sensores, batidas, objetivos, rastro do replay), robo-placa.ts (o mundo ligado aos pinos
                                da placa), pid.ts (o controlador do bloco :::pid), correcao.ts ("robo"), exemplos.ts (arenas prontas);
                                c/Robo.h fica em src/arduino/c/; ArenaSvg.tsx, SimuladorRobo.tsx (rodar + replay + objetivos + sensores),
                                EditorArena.tsx, Blocos.tsx; página #/robotica (src/pages/Robotica.tsx); estilos em src/styles/robotica.css
src/digital/                  → lógica digital: booleana.ts (Quine-McCluskey, expressões, mapa), circuito.ts, fsm.ts, correcao.ts
                                (expressao, circuito, fsm), representacao.ts (bases, complemento de dois, IEEE 754, UTF-8);
                                MapaKarnaugh, EditorCircuito, EditorFsm, Conversores (bases, ieee754, bytes)
src/analise/                  → complexidade.ts (funções de crescimento, Teorema Mestre, níveis da árvore de recursão) e
                                medicao.ts (algoritmos instrumentados, ajuste da constante); puros e testados
src/pseudo/                   → pseudocódigo: sintaxe.ts (tokens, AST, checagem), execucao.ts (interpretador-gerador de eventos),
                                index.ts (RunResult), fluxograma.ts (layout), teste-de-mesa.ts, tabela-verdade.ts (puros, testados)
src/visualizacao/             → motor de visualização: tipos.ts (+ lerGrafo), registro.ts (+ CORREDORES), algoritmos/ (geradores:
                                ordenacao, lineares, busca-binaria, memoria-c, recursao, hashing, arvores, grafos, tecnicas,
                                sequenciais: latch, flip-flop, contador, registrador…),
                                Desenho.tsx (vetor, pilha, fila, tabela), DesenhoMemoria.tsx (memória e lista ligada),
                                DesenhoArvore.tsx (árvore e grafo), layout.ts (posições da árvore), EditorGrafo.tsx (desenhar o grafo),
                                Grafico.tsx, Corrida.tsx, memoria.ts (máquina de memória de C), estado.ts (respostas dos
                                exercícios de estado), sonorizar.ts (nota de cada passo), Visualizador.tsx, Fluxograma.tsx,
                                PassoAPasso.tsx, Grades.tsx, GrafoCommits.tsx (grafo de commits do Git)
src/pages/Carreira.tsx        → Modo Carreira (Fase 18): #/carreira e #/carreira/:chamado (crachá, pastas, lista e leitura);
                                AtenderChamado.tsx (#/carreira/:chamado/atender, a TelaExercicio com o local do problema);
                                XP e cargo em src/dados/carreira.ts (puro e testado); chamados em content/carreira/chamados.json;
                                estilos em src/styles/carreira.css
src/estatisticas/             → calendário, "Revisar hoje", seus dados (backup/zip) e formatação dos números
src/editor/                   → CodeMirror 6 (Editor.tsx; EditorArquivos.tsx: abas de arquivos sobre o Editor), realce estático (realce.ts), linguagens (linguagens.ts),
                                autocomplete da camada 1 (completar.ts) e camada 2 de JavaScript (ts.ts + ts.worker.ts:
                                TypeScript LanguageService num worker; ts-protocolo.ts; tipos-express.ts: o módulo 'express' em pt-BR)
src/dados/                    → Dexie (db.ts, inclusive as notas da teoria); funções puras: progresso.ts, estatisticas.ts, backup.ts
                                (mesclar, zip das soluções e das notas), zip.ts (escritor de zip), rotas.ts; ler-backup.ts (zod,
                                só carregado ao importar)
src/styles/tokens.css         → design tokens dos temas Aero, Aero Noite e Aero Básico (conteúdo, código, séries, `--linha-<trilha>`,
                                vidro e moldura) + @font-face da Selawik e das fontes de código; temas de código
                                (`data-tema-codigo`: One Dark, GitHub Claro); `--no-preto*` = nó preto da rubro-negra
src/styles/moldura.css        → janela, lateral, barra de tarefas, doca, mapa, estações, configurações e acessibilidade
public/icones, public/fundos  → ícones (WebP 96 px) e papéis de parede (WebP; `mini/` = miniaturas); public/fontes/selawik e
                                public/fontes/codigo (JetBrains Mono, Fira Code, Cascadia Code: latin 400, OFL)
src/runners/                  → execução de código (ver abaixo)
runners/csharp/               → projeto .NET (Roslyn em WebAssembly) do runner de C#
scripts/build-csharp.mjs      → gera public/runtimes/csharp/<hash>/ (não versionado)
scripts/validar-conteudo.mjs  → roda as soluções de referência e os blocos da teoria (Pyodide e .NET WASM no Node; JS e DOM
                                no Chrome/Edge instalado, via playwright-core)
scripts/csharp-worker.mjs     → worker_thread do validador que carrega o runtime de C# do site
content/                      → conteúdo (formato documentado no README, "Adicionar conteúdo"); bancos do SQL em content/bancos/*.sql;
                                problemas em content/problemas/,
                                Lógica em content/logica/ (linguagem padrão: pseudocódigo)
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
- `pseudo.worker.ts` — o interpretador de `src/pseudo` num worker (o timeout do host e um limite de passos).
- `js.worker.ts` + `js-nucleo.ts` — JavaScript de console: o código vira um módulo (Blob URL: `import`/`export` e `await` no topo),
  `prompt()` lê as linhas da entrada, `console.*` vai para stdout/stderr, espera timers e `fetch` pendentes; `explicarErroJs`.
- `iframe-host.ts` + `web-nucleo.ts` — HTML: `montarDocumento` (harness na linha do DOCTYPE, guarda nos laços, imports dos
  módulos prontos trocados por URLs `data:`) e `rodarNoIframe` (iframe escondido, `sandbox="allow-scripts allow-forms"`,
  `postMessage` com `canal`). `harnessPagina`, `apiSimulada`, `rodarNoIframe` e `executarJs` são **autocontidas** (`String(fn)`):
  entram no iframe e no `page.evaluate` do validador. `Host` é a interface comum de `WorkerHost` e `IframeHost`.
- `sql.worker.ts` + `sql-nucleo.ts` — SQL: sql.js (SQLite WASM; a cola JS vem no pedaço do worker, o `.wasm` do jsDelivr);
  `executarSql` roda a "preparação" (entrada) calada e depois o código, com comandos de ponto (`.banco`, `.tabelas`, `.esquema`);
  devolve o texto em caixas e também `tabelas` (as do código) no `RunResult`. `compararTabelas` é a comparação da correção.
- `express-simulado.ts` — `moduloExpress` (autocontida, vira o módulo `'express'` no `js-nucleo` por `bibliotecas`): lê as
  requisições da entrada e imprime as respostas.
- `riscv-host.ts` — RISC-V (`RiscvHost`) e lógica digital (`DigitalHost`, tabela-verdade de expressões) na própria página, sem
  worker: o simulador para sozinho em 2 milhões de instruções.
- `VerilogHost` (em `riscv-host.ts`) — só um aviso: SystemVerilog roda no simulador DE0-CV (`src/de0`), não pelos runners.
- `git-host.ts` — Git: roda o script em `src/git/rodar.ts` (carregado sob demanda) numa sessão nova; sem worker (é rápido e
  não trava em laço: não há laços no shell).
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
19. **Pseudocódigo com interpretador próprio** (estilo VisuAlg), não transpilado para JS/Python: precisamos de
    mensagens em português com a linha, checagem de tipos antes de rodar e, principalmente, de **eventos de cada
    passo** (linha, nó do fluxograma, quadros de variáveis, saída) para o passo a passo, o fluxograma e o teste de
    mesa. O interpretador é um gerador (`yield` a cada comando/condição); o runner só consome os eventos.
    Profundidade de chamadas limitada a 250 (geradores aninhados estouram a pilha do JS antes) e `RangeError` vira
    "pilha estourou". `div`/`mod` truncam como C. Problemas gerais não exigem pseudocódigo (`LINGUAGENS_PROBLEMAS`).
20. **Motor de visualização = geradores de `Passo`** (`desenhos`, `linha`, `explicacao`, `variaveis`, `contadores`),
    materializados de uma vez (`todosOsPassos`, até 5000) para o player andar para trás sem recalcular. O código das
    4 linguagens leva rótulos `⟦nome⟧` nas linhas; o passo aponta o rótulo, não o número da linha (um teste confere
    que todo rótulo usado existe nas 4). Índices começam em 0 em todas as linguagens, inclusive no pseudocódigo
    das visualizações. Renderizadores genéricos (vetor, pilha, fila, tabela) recebem só dados; cores pelas classes
    `d-*` sobre tokens, e o destaque também aparece em texto (ponteiros, explicação).
21. **Fluxograma gerado do AST** (`src/pseudo/fluxograma.ts`), layout recursivo próprio (sequência empilhada, `se`
    com ramos lado a lado, laços com a volta pela esquerda), sem biblioteca de grafos. Os ids dos nós são os mesmos
    `no` dos eventos, então o passo a passo acende o nó certo (testado). Só o programa principal é desenhado.
22. **Correções especiais** (`correcao: teste-de-mesa | tabela-verdade`): a resposta é calculada a partir do
    `algoritmo`/`expressao` (não há `testes`/`solucao`); outra tela (`TelaTabela`, escolhida na página porque os
    hooks impedem ramificar dentro da `TelaExercicio`). Cada envio é uma submissão normal com linguagem
    `pseudocodigo` e a tabela como texto, então progresso, estatísticas, histórico e backup funcionam sem mudança.
    Conferir marca as células erradas sem mostrar o valor certo (variação da decisão 13: numa tabela grande, só
    "está errado" seria frustrante). O V/F alterna com toques (bom no celular) e usa atualização funcional.
23. **Sem ligaduras na fonte de código** (`font-variant-ligatures: none`): `>=` virando `≥` confunde quem aprende.
24. **Memória de C simulada, não executada**: os programas de `memoria-c.ts` são descritos passo a passo para uma máquina
    (`memoria.ts`) que calcula endereços (pilha descendo de 0x7ff0, heap de 0x5000, dados de 0x1000) e setas; o
    desenho mede as caixas no DOM para traçar as setas. Executar o C de verdade não daria os quadros nem os nomes. Cada
    programa foi conferido com um compilador (as saídas estão nos testes). `free` deixa as setas que chegam ao bloco,
    desenhadas como penduradas.
25. **Exercício de estado** (`correcao: "estado"`): a resposta sai do primeiro passo com o `marco` pedido, então o gerador
    é a fonte da verdade (mesma ideia da decisão 22). A linguagem da submissão é a da trilha. Errar só marca a pergunta.
26. **Medição empírica em JavaScript, não nos runners**: `medicao.ts` tem os algoritmos instrumentados (contam
    comparações) e mede com `performance.now()` em fatias (`setTimeout`) para não travar a página. Pelos runners o tempo
    seria dominado por compilação e mensagens. O gráfico mostra a curva teórica com a constante de mínimos quadrados.
27. **Cores das séries por entidade** (`--serie-1..6`, claro e escuro): no gráfico a cor segue o `cor` da série (a mesma
    função/algoritmo mantém a cor ao marcar e desmarcar), legenda sempre com 2+ séries e rótulo no fim com até 4.
28. **AED: teoria em C, exercícios em C, Python e C#**. O `trilha.json` diz `c` (a linguagem dos blocos); cada exercício de
    implementação lista as três linguagens e o validador roda as três soluções.
29. **O harness do Python volta o limite de recursão a 1000 a cada execução**: o interpretador é reaproveitado, e um
    `setrecursionlimit` alto deixado por uma execução fazia a próxima recursão infinita estourar a pilha do JavaScript
    (erro fatal do Pyodide) em vez de dar `RecursionError`.
30. **Árvores e grafos nos geradores**: as árvores dos geradores (`ArvoreBin` em `arvores.ts`) têm ponteiro para o pai, para
    rotações e consertos da rubro-negra ficarem iguais aos do livro; o desenho recebe só nós e ids (`k<chave>`) e o layout é
    próprio (`layout.ts`: folhas da esquerda para a direita, pai no meio dos filhos), sem biblioteca. Grafos têm vértices
    A–J, origem sempre A e **vizinhos em ordem alfabética**, para a ordem de visita ser única (exercícios de estado). O
    editor clicável e o texto (`A-B:4 C`) passam pelo mesmo `lerGrafo`, que recusa laço, aresta repetida, peso faltando e
    mais de 20 arestas.
31. **Respostas de estado com árvore = pré-ordem** (com `V`/`P` na rubro-negra): a pré-ordem determina a forma de uma árvore
    de busca e cabe numa linha. Grafo e tabela não viram resposta (use `campo` ou outro desenho); posições vazias aparecem
    como `-`, e o validador recusa respostas com vazio ou `∞` e opções da entrada que não existem.
32. **Entradas de teste pequenas** (o gerador limita cada uma a 24 KB): os `exercicios.json` viram pedaços JS que o service
    worker guarda no precache; com 10⁵ elementos por teste a trilha de AED passava de 70 MB. Os enunciados mantêm os limites
    "de verdade" (10⁵); os testes conferem a resposta, não a complexidade.

33. **Nome "Linha de Código" e Aero como tema principal** (pedido na Fase 7, no lugar de Claro/Escuro/Aero da especificação):
    Aero (padrão), Aero Noite e Aero Básico (sem vidro). "Automático" é resolvido no JS (`src/config.ts` e o script do
    `index.html` sempre põem `data-tema`), então o CSS não repete o tema escuro numa media query. `prefers-reduced-transparency`
    troca o vidro por cores sólidas. O antigo `localStorage.tema` (claro/escuro) é migrado.
34. **Moldura estilo Vista/7, no meio-termo**: janela maximizada (flutua com papel de parede só a partir de 1600 px; gadgets só na
    tela inicial a partir de 1500 px); caminho em vez de barra de endereço; a barra de tarefas troca de trilha e mostra o progresso;
    a lateral é contextual (tópicos e exercícios dentro de uma trilha) e some na página do exercício abaixo de 1280 px. Abaixo de
    900 px: barra de cima + doca. **O conteúdo rola dentro de `.conteudo`, não a página**: `sticky` usa `top` relativo a ela e a
    Moldura volta a rolagem ao topo a cada rota (não use `window.scrollTo`). As migalhas das páginas só aparecem no celular.
35. **Índice do conteúdo no build** (`virtual:indice-conteudo`, plugin no `vite.config.ts`): ids e títulos de trilhas, tópicos,
    exercícios e problemas. Busca, mapa, barra de tarefas, lateral e títulos usam isso sem baixar os `exercicios.json` (com os
    testes). `addWatchFile` precisa de caminho absoluto: com relativo o Vite tenta resolvê-lo como import.
36. **Imagens geradas para o projeto** (ícones e papéis de parede, `docs/redesign/prompts-imagens.md`), em WebP: ícones e miniaturas
    no precache; as fotos só quando escolhidas (cache primeiro em tempo de execução). O padrão ("Do tema") é a aurora desenhada em
    SVG (`public/fundos/aurora-desenhada*.svg`, a do mockup), que fica nítida em qualquer tela e entra no precache. Selawik (OFL) é só a reserva da Segoe UI.
    Nada de arte da Microsoft (logo, orbe, papéis de parede, sons).
37. **Sons sintetizados** (Web Audio), **desligados por padrão**. `notificar` mostra o balão e toca o som do tipo; os três tipos de
    exercício chamam `avisarEnvio` depois do `registrarSubmissao` ("Tópico concluído" quando era o último que faltava).
38. **Movimento com parcimônia**: a janela abre uma vez, os balões entram, botões e itens acendem rápido e apagam devagar (como no
    Vista) e o brilho da barra de tarefas segue o mouse. Nada em loop; `prefers-reduced-motion` desliga tudo.
39. **Configurações do editor sem recriar o editor**: cores por `data-tema-codigo` na raiz, que redefine os `--cod-*` (e
    `--cod-padrao`/`--cod-margem`) só em `.editor` e `pre.codigo` (o código dentro do texto fica com as cores do site); fonte, tamanho
    e altura da linha por variáveis CSS (`--fonte-codigo`, `--editor-tamanho`, `--editor-altura-linha`) + `requestMeasure`; tab e
    quebra de linha por um `Compartment`. Ligaduras só com a Fira Code (exceção à decisão 23, escolhida pelo aluno: classe
    `ligaduras` na raiz). Fontes servidas do próprio site (subconjunto latino, peso 400; itálico sintetizado nos comentários).
40. **Autocomplete da camada 1 sem dependência nova** (`completar.ts`): listas de palavras-chave/funções, `snippetCompletion` e
    `completeAnyWord` filtrado, por `language.data` de cada linguagem e com `ifNotIn` para comentários e strings; o Python usa o do
    `@codemirror/lang-python`. Dicas do CodeMirror no `body` (`tooltips({ parent })`): o `.editor` tem `overflow: hidden` e cortava a
    lista. **Camada 2 (TypeScript num worker) adiada para a Fase 9**, quando existir editor de JS/TS.
41. **Painel do tópico por container query** (`.topico`, ≥ 1060 px), porque a lateral da moldura muda a largura útil. Os títulos
    vêm do DOM já desenhado (ids `secao-N`) e o atual sai da rolagem do `.conteudo`. Notas: tabela `notas` (versão 2 do Dexie),
    gravadas 500 ms depois de parar de digitar e ao sair do tópico; nota vazia é apagada. **Backup versão 2** (com `notas`); a
    versão 1 continua importável (o schema põe `notas: []`).
42. **Som do player = função pura do passo** (`sonorizar.ts`): o destaque mais importante (trocar > comparar > achar > visitar)
    escolhe o timbre, e o valor, normalizado pelos valores do desenho (a posição quando não há números), escolhe a nota da
    pentatônica C4–C6. Toca só no avanço automático (Tocar), com os sons ligados e sem o mudo do player; `prefers-reduced-motion`
    não cala o som.
43. **Linha ativa do editor translúcida**: ela fica acima da camada de seleção do CodeMirror; opaca, escondia a seleção na linha do
    cursor (o "bug da seleção" da Fase 8). Seleção sem foco fica mais clara.
44. **Trilha Web: a página roda num iframe isolado**, com o harness na linha do DOCTYPE e uma guarda nos laços (laço infinito não
    trava o site). Exercícios de página inteira usam um só editor.
45. **Cada verificação roda numa página nova**; o resultado sai no formato comum da correção e a submissão é gravada com a
    linguagem `html`.
46. **API REST simulada em memória** para os exercícios que fazem requisições.
47. **Módulos prontos como URLs `data:`/Blob escritas no código**: o import map não resolve `./` quando a base é `about:blank`.
48. **Camada 2 do autocomplete = LanguageService do TypeScript** num worker, com `checkJs` desligado e `jsDoHtml` para os scripts
    dentro do HTML.
49. **O validador da trilha Web usa o Chrome/Edge instalado** (headless com `--disable-features=IsolateSandboxedIframes`).
50. **Git = isomorphic-git num sistema de arquivos próprio em memória** (não lightning-fs): cada terminal começa do zero, não
    precisa persistir, e o mesmo código roda no Node (validador e testes). Cada escrita avança o `mtime` 1 s (o isomorphic-git
    compara `stat`s) e `promises` é campo próprio do objeto (exigência do `bindFs`). O pacote `buffer` dá o `Buffer` global.
51. **Relógio fixo nos commits** (começa em 2026-03-02 09:00 -03:00 e soma 1 min por commit): os hashes se repetem, então o
    rascunho de um exercício é a lista de passos (comandos e arquivos salvos no nano), refeita ao abrir a página, e a teoria e as
    soluções podem citar hashes.
52. **Estado de merge é nosso**: `.git/MERGE_HEAD`, `MERGE_MSG` e `LC_CONFLITOS` (o isomorphic-git não grava estado de merge). O
    merge com conflito usa `abortOnConflict: false`, troca o rótulo do nosso lado por `HEAD`, põe no stage o que juntou sem conflito e
    recusa começar com mudanças locais em arquivos rastreados. `revert` = commit sintético (árvore do pai) + `cherryPick`.
53. **"GitHub" = repositórios bare em `/github/<usuario>/<repo>.git`** dentro da mesma sessão; as URLs HTTPS e SSH do GitHub apontam
    para eles (outras URLs são caminhos). Fetch e push copiam os objetos soltos (não há transporte local no isomorphic-git); push sem
    `-f` é recusado quando o remoto tem commits que o local não tem. Colegas são simulados na preparação (clone em `/tmp`, push).
54. **`git` é uma linguagem dos runners** (`Lang`), com `GitHost` (sem worker): permite `executar`/`preveja` com ```git na teoria e o
    Laboratório. O script para no primeiro erro (como `bash -e`); linhas de dica vão para stderr. `-q` silencia os comandos do git.
55. **Correção "git" pelo estado final** (mesmo formato de `verificacoes` da "dom", sem `largura`): a preparação oculta roda numa
    sessão nova, depois os passos do aluno, e cada verificação é o corpo de uma função assíncrona com os ajudantes de `verificar.ts`.
    `afirmar` falso → resposta errada; outro erro → `runtime_error`. A submissão guarda os comandos (linguagem `git`, extensão `.sh` no zip).
56. **Grafo de commits com renderizador próprio** (`GrafoCommits.tsx`, layout em `grafo.ts`): o `GrafoView` do motor tem viewBox fixo
    e posições livres; aqui são faixas (o primeiro pai segue a coluna do filho) com uma linha por commit, como o `git log --graph`.
57. **Isomorphic-git só onde é usado**: `TelaGit`, `BlocoTerminal`, o `GitHost` e a página `#/git` são `lazy` (≈ 80 KB gzip).
    A cola fica em `src/git/cola.ts` (referência fixa da página, não conteúdo de trilha); um teste roda todos os exemplos.
58. **Mapa de linhas sem cruzamentos** (`layout-mapa.ts`): cada linha tem a sua fileira; a filha começa na coluna da última estação
    da mãe, ligada por uma baldeação vertical; as fileiras seguem a árvore em profundidade, então dentro de uma baldeação só há
    descendentes (que começam nela ou à direita) e nada se cruza, com qualquer número de linhas. O nome fica no fim da linha.
    `LINHAS` em `MapaLinhas.tsx` já lista todas as trilhas previstas; as sem conteúdo somem e as filhas sobem para a avó.
59. **SQL = sql.js 1.17 num worker**: a cola JS entra no pedaço do worker (o pacote npm, mesma versão no validador; um teste compara
    `SQLJS_VERSION` com o `package.json`) e o `.wasm` (≈ 690 KB) vem do jsDelivr com `locateFile`, no cache primeiro da decisão 1.
    `PRAGMA foreign_keys = ON` sempre. Os bancos de exemplo são `content/bancos/*.sql` (`import.meta.glob` com `?raw`).
60. **Comandos de ponto são nossos** (`.banco`, `.tabelas`, `.esquema`, com os nomes em inglês do sqlite3 como sinônimos): a entrada
    dos blocos e dos exercícios é a "preparação do banco" e roda calada antes do código; erros nela aparecem como "Erro ao preparar
    o banco". A saída é texto (tabela em caixas, números à direita, 100 linhas no máximo) para servir a `executar`, Laboratório e
    correção comum; as tabelas brutas vão em `RunResult.tabelas`.
61. **Correção "sql" contra a solução de referência**, não contra saídas escritas: compara a **última** tabela (sem nomes de coluna;
    números com 12 algarismos) no banco do exercício e em cada `variacao` (SQL rodado depois do banco, casos ocultos no envio). A
    ordem só conta se a solução (ou o `conferir`) tem `ORDER BY`. DML/DDL usam `conferir` (rodado depois do código do aluno).
    A submissão grava a consulta com linguagem `sql`.
62. **Back-end = Express simulado dentro do runner de JavaScript**: `bibliotecas` no `js-nucleo` troca o import `'express'` por um
    Blob com `moduloExpress` (autocontida, como as funções da decisão 44), só quando o código cita o nome. As requisições chegam
    pela entrada (`prompt()`), então os exercícios usam a correção comum por saída e o validador não precisou de nada novo.
    Cada requisição espera a resposta por até 1 s. Express 5: `req.body` é `undefined` sem `express.json()`.
63. **Tipos do Express no LanguageService** (`tipos-express.ts`, `declare module 'express'` com documentação em português) em
    vez de `@types/express`: só a parte simulada, e o aluno vê nas dicas exatamente o que funciona.
64. **SQL e back-end dentro da trilha Web**, não linhas novas (a especificação lista os dois na Web). **Guias são tópicos com
    `"guia": true`**: sem `exercicios.json` (o schema exige a ausência) e concluídos quando a teoria foi vista (`topicoCompleto` em
    `src/moldura/progresso.ts`, usado no mapa, na lateral e na página da trilha).
65. **Tabelas em caixas não quebram linha** (`.tabelas-sql pre.saida`, rolam de lado): quebrar desmonta o desenho, mais ainda no celular.

66. **RISC-V com o rvasm/rvdis do simulador DE0-CV**, copiados sem mudança para `src/riscv/vendor/` (um teste confere o SHA-256) e
    carregados como texto (`?raw` no navegador, do disco no validador) e avaliados com `new Function`. O que falta fica por fora em
    `montador.ts`: a **extensão M** (a linha vira um `add` e a palavra é corrigida depois), os endereços dos rótulos (segunda montagem
    com `la x0, rótulo`) e strings em UTF-8. Limites herdados: não há `lw rd, rótulo` (use `la` + `lw 0(reg)`) e rótulos usados
    antes de definidos em `la`/`li` precisam estar abaixo de 0x800.
67. **Mapa de memória dos labs**: código em 0x0 (até 0x1FF, a busca de instruções é separada), E/S mapeada para `lw`/`sw` de 0x100 a
    0x1FF (LEDs 0x104, displays 0x108, botões 0x110 ativos em zero, chaves 0x120), `.data` em 0x200, 64 KB, `sp` = 0x10000 e
    `gp` = 0x200. Ecalls do RARS (1, 4, 5, 8, 10, 11, 12, 34, 35, 36, 63, 64, 93). O programa acaba no fim do código, numa ecall 10
    ou num `j` para ele mesmo (o laço final dos labs).
68. **CPU própria em TypeScript** (`cpu.ts`), não o simulador da placa: precisamos de passo para trás (histórico de mudanças), das
    paradas explicadas em português e de rodar no validador. **Sem parameter properties nem enums** nos arquivos importados pelo
    validador: o Node só remove tipos (`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`).
69. **Correção "riscv" contra a solução de referência** (mesma ideia das decisões 22, 25 e 61): o `conferir` lista o que comparar
    (registradores, rótulos em palavras ou bytes, texto, saída, LEDs, displays) e cada `variacao` ("nome = valor": registrador,
    rótulo, `sw`, `key`, `entrada`) é um caso oculto no envio. A preparação escreve palavras de 4 bytes nos rótulos e strings com o
    `\0`: os exercícios deixam `.space` depois dos rótulos que as variações podem aumentar.
70. **Lógica digital corrigida na página** (linguagem `digital`, sem worker): `expressao` compara a tabela-verdade com a `funcao`
    (mintermos e don't cares) e só exige a forma mínima quando `minimizar`; `circuito` compara com o circuito da solução e confere
    `portas` e `maxPortas` (o código inicial fixa entradas e saídas); `fsm` procura em largura uma sequência que diferencie as duas
    máquinas (equivalência de comportamento, não de nomes de estado).
71. **Quine-McCluskey com cobertura mínima exata** (porte do boolmin.js, MIT): menos termos, depois menos literais. Funções de
    até 4 variáveis nos exercícios (é o que o mapa de Karnaugh desenha).
72. **Circuitos sequenciais como visualizações** (`sequenciais.ts`, tabela "linha do tempo"), não um renderizador de formas de onda:
    os exercícios de estado (decisão 25) servem para "qual é Q depois do pulso 3?".
73. **Simuladores pesados lazy**: `TelaAoc`, `BlocosAoc`, a página `#/riscv` e o montador (o `?raw` do rvasm) só entram quando
    usados. Blocos `:::riscv` podem ter laço infinito (programas de E/S): o validador aceita tempo esgotado neles, mas não erro.

74. **Vários arquivos = um texto só ("pacote")**: linhas `// ===== arquivo: nome.ext =====` (+ ` (pronto)` = só leitura) separam os
    arquivos (`src/conteudo/arquivos.ts`, sem dependências). Rascunhos, submissões, histórico, estatísticas e backup continuam com
    uma string; só o editor (`EditorArquivos`), os runners, o zip (pasta por exercício) e o `CodigoEstatico` sabem dividir. Os
    arquivos prontos voltam ao original antes de corrigir (`comProntosOriginais`). Um código sem a marca na primeira linha é um
    arquivo comum, então nada antigo mudou.
75. **C com vários arquivos**: todos os arquivos vão para o diretório do clang e só `.c`/`.cpp` são compilados; os diagnósticos
    ganham `arquivo`. Os erros do ligador (`undefined symbol`, `duplicate symbol`) são traduzidos (`explicarLigacao`).
76. **C# com várias árvores, cada uma começando com `#line 1 "Nome.cs"`**: o Roslyn mapeia diagnósticos e o PDB para o nome do
    arquivo, mas a árvore continua sem caminho (decisão 4: com caminho, o checksum usa `Task.Run` e trava o WASM). O mapa
    IL → linha guarda o documento de cada *sequence point*. Mudou o `Runner.cs`: `npm run build:csharp` de novo.
77. **SystemVerilog roda no simulador DE0-CV publicado** (iframe `?embed=1`, protocolo `de0: 1` do `docs/EMBED.md` dele), não num
    Yosys nosso: o modo embutido já existia, com síntese, placa, ondas e o comando `rodarVetores`. Origem conferida nos dois
    sentidos (`ORIGEM_SIMULADOR`). "Abrir no simulador" usa o link `#p=` (deflate-raw + base64url, o formato do "Compartilhar"
    dele).
78. **Correção "verilog" por vetores em sequência** (`vetores`: entradas, ciclos, esperado), visíveis primeiro e ocultos no fim,
    porque cada vetor continua o estado do anterior. A resposta do simulador vira o `ResultadoCorrecao` comum (`src/de0/correcao.ts`),
    então submissões, estatísticas e histórico não mudaram. Registradores começam em 0 e o `SIM` está definido.
79. **O validador corrige o Verilog no mesmo simulador**: uma página `http://localhost:4799/placa.html` servida pelo Playwright
    (origem aceita pelo simulador) com o cliente embutido antes do iframe. Precisa de internet e do Chrome/Edge (`SIMULADOR_URL`
    troca o endereço). Achado: com o endereço de uma memória vindo direto de um registrador, o Yosys junta o registrador à porta
    de leitura e no ciclo 0 a leitura dá 0; os vetores desses exercícios começam com 1 ciclo.
80. **.zip do lab** (`src/de0/lab.ts`): os arquivos, `project.qpf`/`project.qsf` (top `top`, os `.sv` menos testbenches) com os
    pinos do `DE0_CV.qsf` dos labs (menotti/aoc, Unlicense) e um LEIAME com Quartus, Makefile dos labs e Icarus Verilog.
81. **Processador da placa próprio** (`src/de0/soc/`, domínio público), não o `riscvmulti.sv` do lab 10 (é a resposta de um lab):
    RV32I de **ciclo único**, memória de 64 KB lida de forma assíncrona (o simulador aceita; a FPGA não, por isso o comentário
    `shortcut` no `top.sv`), E/S do lab 08 e 2 ciclos de partida que põem `sp`/`gp` como a CPU do site. Ecall com a7 = 10/93 para;
    as outras são ignoradas (sem console); extensão M = instrução inválida (o botão avisa). O validador compara com a CPU do site
    instrução por instrução (ciclo 2 + k = instrução k). O botão abre o link numa aba (aberta já no clique, por causa do bloqueio de
    pop-up); o `.asm` vai como `programa.asm` para o simulador não remontar com o montador dele (sem a extensão M).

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

82. **Processador por dentro sobre a CPU do site** (`src/organizacao/rastro.ts`): o programa roda na `Maquina` de `cpu.ts` e cada
    instrução executada vira um registro (classe, registradores lidos e escritos, desvio tomado, acesso à memória). Datapath,
    pipeline e cache são funções puras desse rastro, então o diagrama mostra o caminho que o programa fez de verdade (laços, desvios
    tomados) e não um modelo à parte. A E/S (0x100–0x1FF) não passa pela cache.
83. **Pipeline clássico dos livros** (P&H, Harris): banco escreve antes de ler, operandos usados no EX (inclusive o dado do `sw` e a
    comparação do desvio), desvio resolvido no fim do EX (2 instruções descartadas a cada erro), forwarding EX/MEM e MEM/WB, load-use
    = 1 bolha. Predições: parar, não tomado, 1 bit e 2 bits (contador começa em 1; saltos entram na tabela). O multiciclo é só a
    contagem de ciclos por classe do lab 10 (lw 5, sw/R/I/jal 4, desvio 3).
84. **Cache**: write-back aloca na escrita, write-through não aloca; as falhas são classificadas (3 Cs) comparando com uma cache
    totalmente associativa LRU do mesmo tamanho. AMAT = acerto + taxa de falhas × penalidade.
85. **Sinais com os nomes do Harris & Harris dos labs** (RegWrite, ImmSrc, ALUSrc, ALUControl, MemWrite, ResultSrc, Branch, Jump,
    PCSrc), estendidos para lui/auipc/jalr (ResultSrc Imediato e PC+imm, PCSrc ULA). Um teste confere o resultado e o próximo PC de
    cada instrução contra a CPU do site.
86. **Correção "simulacao"** (mesma ideia das decisões 22 e 25): `simulador` (datapath, pipeline, cache, desempenho), `entrada` (o
    programa ou os endereços), `opcoes` e `perguntas` com `campo`; a resposta é calculada (`respostasSimulacao`), não há testes nem
    solução e a linguagem é `riscv`. Números com tolerância de 1% (ou 0,01), vírgula ou ponto, `%` opcional; listas separadas por
    espaço (H/M aceita acerto/falha/hit/miss). A tela de perguntas é comum com a de estado (`TelaPerguntas`).
87. **`bolhas` no `conferir` dos exercícios `riscv`**: compara as bolhas de dados (com forwarding) do programa do aluno com as da
    solução, calculadas no programa sem a preparação. Serve para "reordene para tirar as bolhas" sem perder a correção por estado.
88. **`#/processador` e os blocos são lazy** (Ferramentas, desenho e CSS entram só quando usados). O diagrama do pipeline para em 120
    instruções e o rastro em 100 mil.

89. **Simulador de circuitos próprio** (`src/eletronica/mna.ts`), não o CircuitJS embutido: precisamos rodar a mesma simulação no
    validador e na correção, medir peças por nome e mostrar tudo em português e nos temas do site. Análise nodal modificada com
    eliminação de Gauss; fios e chaves fechadas = 1 mΩ; ilhas sem terra ganham um terra (no − de uma fonte); sistema singular vira
    erro em português. O texto do circuito abre no CircuitJS só como link de referência.
90. **Diodo, LED e transistor por partes** (queda constante + R_ON 0,01 Ω, ou aberto com G_OFF 1e-9; NPN: V_BE 0,7, V_CE(sat) 0,2,
    corte/ativa/saturação), iterando os estados até ficarem coerentes. São os modelos das contas de bancada que a teoria ensina, então
    a resposta calculada bate com a conta do aluno; o exponencial de Shockley daria respostas que a conta não reproduz.
91. **Transitório por Euler implícito** (modelos companheiros de C e L), passo de t/2000 (no máximo 1/200 do período da onda mais
    lenta); em DC o capacitor é aberto e o indutor um fio. Médias de PWM (`Vmed`) rodam 100 períodos e fazem a média dos 20% finais.
92. **Circuito = texto de uma peça por linha sobre uma grade** (`circuito.ts`): é o que o rascunho, a submissão (linguagem `circuito`,
    `.txt` no zip), o histórico e o backup guardam, como os outros editores visuais (decisão 70). Fios só ligam pelas pontas.
93. **Correção "medidas"**: o aluno monta/ajusta e a correção mede (faixa `min`/`max` ou `valor` ± `tolerancia`, padrão 2%); `pecas`
    lista as que não podem mudar (senão "troque a fonte para 3 V" passaria sempre). Curto-circuito (> 10 A) reprova. Cada medida é
    um caso do resultado comum.
94. **`simulacao` também para eletrônica** (simuladores `circuito`, `cores`, `protoboard`, linguagem `circuito`): a resposta sai do
    simulador (mesma ideia das decisões 22, 25 e 86); o circuito aparece sem valores medidos e fica vivo depois de responder.
95. **Cores da tensão por tokens** (`--tensao-pos`, `--tensao-neg`, `--tensao-zero`, `--corrente`, `color-mix` pela fração da maior
    tensão), como no CircuitJS (verde = alto, cinza = 0 V), e os pontos da corrente param com `prefers-reduced-motion`.

96. **Arduino simulado na API, não no chip** (relatório em `docs/fase16-prototipo-arduino.md`): o sketch é compilado pelo clang do
    site (decisão 3, wasm32) contra um `Arduino.h` nosso, e `pinMode`, `millis`, `Serial`… viram imports do módulo `arduino`
    (`placa.ts`). Emular o ATmega328P (avr8js) exigiria um avr-gcc no navegador: os que existem no npm são novos, de um mantenedor
    só, de 33 a 55 MB e um é AGPL. Consequências: `int` tem 32 bits (16 no Uno; a teoria avisa) e só `delay`/`millis`/chamadas da
    API contam tempo, não as instruções.
97. **Dois modos**: o rápido (correção, validador, `executar`) roda com relógio simulado e entradas do roteiro, e o `delay` só soma
    tempo; o ao vivo roda num worker com **JSPI** (`WebAssembly.Suspending` no import `ceder`, chamado nas funções da API): o
    programa pausa sem travar a página e recebe botões e potenciômetros na hora. Sem JSPI (Firefox, Safari) a placa reproduz 10 s
    do modo rápido. Rotinas de interrupção nunca cedem (rodam na borda, entre duas chamadas da API).
98. **Compilação rápida**: o `nucleo.cpp` é compilado uma vez por instância do clang e só o sketch compila a cada execução (≈ 0,4 s);
    a `String` é nossa, sem `<string>` (o `std::string` somava ≈ 3 s a cada compilação).
99. **Correção "arduino" por linha do tempo** (mesma ideia das decisões 61 e 69): sketch e solução rodam em cada cenário e se
    comparam as mudanças do que o `observar` lista (pinos, serial por linhas, telas do LCD que duram ≥ 5 ms, servo, tom), com folga
    de max(3 ms, 2%) no tempo. Linguagem `arduino` nas submissões (`.ino` no zip).
100. **Componentes = texto** (`componentes.ts`, uma peça por linha: `led D13 vermelho`, `lcd`, `servo D9`…), desenhados com o
    `@wokwi/elements` (MIT, só os elementos usados, pedaço lazy); o simulador não liga peças entre si: cada uma lê ou escreve pinos.

101. **O robô é programado com o Arduino da Fase 16**, não com uma API própria: a `Robo.h` só usa a API do Arduino nos pinos de um kit
    com ponte H L298N (motores D4–D9, encoders D2/D3 em interrupção, sensores de linha A0–A4, ultrassom D11/D12, para-choque D10), e
    o mundo (`mundo.ts`) acompanha o relógio da placa pelo gancho `aoAvancar` (passos de 1 ms), lê os motores dos pinos e escreve os
    sensores com `placa.sensor` (dispara interrupções sem virar evento). A entrada que começa com `arena` liga o modo robô no mesmo
    `run('arduino', …)`; o resultado leva o rastro em `RunResult.robo`. Um robô de verdade ligado assim roda o mesmo sketch.
102. **Física de propósito simples**: cada roda segue o comando com atraso de 1ª ordem (0,15 s acelerando, 0,02 s freando) e zona
    morta de 12% do PWM; batida não desliza (o robô para, as rodas patinam e os encoders contam); ruído com semente fixa. Só o
    modo rápido + replay (sem modo ao vivo): a correção e o validador rodam o mesmo caminho, e o replay mostra tudo depois.
103. **Correção "robo" por objetivos da arena**, não contra a solução: o caminho pode ser outro. Objetivos de estado (`estacionar`,
    `posicao`, `angulo`) exigem o robô parado no fim; a simulação acaba cedo quando chegar/coletar/parar já foram cumpridos. Como o
    sketch não lê a arena, as arenas ocultas só servem a exercícios que decidem pelos sensores (os de caminho fixo têm uma arena).
104. **PID do bloco em TypeScript** (`pid.ts`, sobre o `Mundo`): os sliders recalculam o percurso e o gráfico na hora, sem compilar.
    Nesta física o P não fica instável (os sensores 6 cm à frente amortecem): Kp alto faz o erro trocar de sinal a toda hora e o D
    acalma isso; os exercícios conferem o que dá para medir (seguir a linha, cantos fechados, chegar no tempo).

105. **Modo Carreira opcional e por fora do estudo**: `config.carreira` (desligado por padrão) só põe o atalho na lateral; a rota
    `#/carreira` existe sempre (no celular, sem lateral, o caminho é Configurações → Modo Carreira). Nada de balões, sons ou
    indicadores da carreira na moldura nem nas telas de estudo.
106. **Chamado = o mesmo problema geral**: `AtenderChamado` usa a `TelaExercicio` com o mesmo `local` de `Problema.tsx` (trilha
    `problemas`, tópico = primeira tag, mesmo id), então rascunho, submissões, progresso, histórico e backup são os mesmos nos dois
    modos; só mudam migalhas, `rotaDe`, `voltar` e `descricao`.
107. **XP e cargo não são guardados** (`src/dados/carreira.ts`, como as estatísticas da decisão 15): só o primeiro aceito de cada
    exercício conta (trilha 10 + 5 sem dica nem solução; chamado 30 + 15), cargos em 0/300/1500/5000. Sem tabela nova no Dexie e
    sem mudança no backup: importar dá o mesmo cargo. Os chamados chegam pela dificuldade do problema (fácil: estagiário; médio:
    júnior; difícil: pleno), e um problema resolvido no modo de estudo já aparece em Resolvidos.
108. **Chamados são conteúdo** (`content/carreira/chamados.json`, `ChamadoSchema`): e-mails de pessoas e empresas fictícias, datas de
    2010, um por problema (`validarEstrutura` confere que o problema existe e não se repete). O campo `tipo` só aceita `"problema"`:
    é o encaixe da Fase 21, que acrescenta `"pentest"` (um desafio da trilha de Segurança) sem mudar o resto da carreira. Carregados
    pela página lazy (zod e conteúdo fora do pedaço principal, decisões 16 e 35).
