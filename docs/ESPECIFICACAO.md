# Especificação do projeto (prompt original, na íntegra)

> Este arquivo guarda o prompt original do projeto, sem resumo nem edição.
> Decisões tomadas depois (e eventuais desvios justificados) ficam em `CLAUDE.md` e `PROGRESSO.md`.

---

Quero construir um site estático (hospedado no GitHub Pages) para treinar as linguagens e disciplinas da minha faculdade (Ciência da Computação, UFSCar). Interface toda em português do Brasil.
Este é o repositório: https://github.com/joao-terra-png/treino-programacao

## Como trabalhar
- Este projeto é grande e será feito em várias sessões. Na Fase 0, salve ESTE PROMPT COMPLETO, sem resumir, em docs/ESPECIFICACAO.md. Crie e mantenha também:
  - CLAUDE.md: visão geral, arquitetura, decisões tomadas e convenções (e instrução para sempre ler docs/ESPECIFICACAO.md e PROGRESSO.md antes de começar).
  - PROGRESSO.md: fases concluídas, fase atual, pendências e problemas conhecidos.
- Faça UMA fase por sessão. Ao terminar: atualize o PROGRESSO.md, faça commit, abra um pull request e me explique como testar.
- Em sessões futuras eu direi apenas "leia o PROGRESSO.md e faça a próxima fase".
- Se alguma decisão técnica desta especificação se mostrar inviável, pare, explique e proponha alternativas antes de seguir.

## Objetivo
1. Trilhas por linguagem (foco inicial: C# e Python; depois C, C++, Java), divididas em tópicos, cada um com teoria didática e interativa + exercícios.
2. "Problemas gerais": problemas independentes de linguagem (entrada/saída padrão), resolvidos na linguagem que eu escolher.
3. Trilha de Lógica de Programação.
4. Trilha de Análise de Algoritmos e Estruturas de Dados (AED).
5. Trilha Web (HTML, CSS, JavaScript, back-end simulado e SQL).
6. Guia interativo de Git e GitHub.
7. Trilha de Arquitetura e Organização de Computadores (AOC): representação de dados, lógica digital, Verilog/SystemVerilog na placa DE0-CV (integrando meu simulador existente), Assembly RISC-V e organização do processador.
8. Trilha de Eletrônica, Arduino e Robótica, com simulação interativa.
9. Estatísticas detalhadas do meu desempenho.

## Stack
- Vite + React + TypeScript estrito, HashRouter (por causa do GitHub Pages).
- Persistência local em IndexedDB (Dexie). Sem backend, sem login.
- Deploy via GitHub Actions para o GitHub Pages, com o `base` do Vite configurado.
- PWA com modo offline (service worker) depois da primeira visita, como já faço no meu simulador DE0-CV.

## Editor (CodeMirror 6, precisa funcionar no celular)
- Realce para C#, Python, C, C++, Arduino, Java, JavaScript/TypeScript, HTML, CSS, SQL, Verilog/SystemVerilog e Assembly RISC-V.
- Configurações salvas no localStorage, com preview ao vivo: tema de cores (One Dark, GitHub Claro e um tema "Aero"), fonte (JetBrains Mono, Fira Code com ligaduras, Cascadia Code), tamanho da fonte, altura da linha, tab de 2 ou 4 espaços, quebra de linha.
- Recursos: autoclose de parênteses/aspas, indentação automática, destaque do par de colchetes, dobrar blocos, buscar/substituir, numeração de linhas, múltiplos cursores.
- Erros do compilador/interpretador/montador sublinhados na linha certa (parsear linha/coluna da saída dos runners).
- Autocomplete em camadas:
  1. Todas as linguagens: palavras-chave, snippets (for, if, while, class, método, Main, setup/loop, module, always_ff...) e identificadores do arquivo. Em RISC-V: instruções e registradores com descrição. Em Arduino: funções da API com descrição.
  2. JavaScript/TypeScript: autocomplete semântico com TypeScript num worker (ex.: @valtown/codemirror-ts), com tipos e documentação ao passar o mouse.
  3. (Fase futura) Python via Jedi no Pyodide e C# via serviço de completion do Roslyn.
- Formatar código com Prettier para JS/HTML/CSS.
- Atalhos: Ctrl+Enter roda; Ctrl+Shift+Enter submete.

## Execução de código (parte crítica)
Interface comum de runner:
  run(lang, code, stdin, timeoutMs) -> { status: "ok"|"compile_error"|"runtime_error"|"timeout", stdout, stderr, timeMs }
Cada runner roda num Web Worker; timeout = encerrar e recriar o worker (proteção contra laço infinito).
- Python: Pyodide carregado sob demanda; stdin alimentado por string; stdout/stderr capturados.
- C#: compilar e executar no navegador com Roslyn sobre .NET WebAssembly (sugestão: projeto `dotnet new wasmbrowser` com um método [JSExport] que recebe código e stdin, compila com Microsoft.CodeAnalysis.CSharp e executa o assembly em memória, redirecionando Console.SetIn/SetOut). Atenção às referências de metadados (pode ser preciso desativar o formato webcil ou empacotar reference assemblies). Carregar só quando necessário, com barra de progresso, e manter em cache. O build do .NET roda no GitHub Actions.
- C e C++: compilar no navegador, preferencialmente com clang compilado para WebAssembly (serve para C, C++ e para os sketches de Arduino); TinyCC só como alternativa para C se o clang for inviável. Precisa suportar ponteiros, malloc/free, structs, stdio e a biblioteca padrão básica de C++. Detectar e reportar acesso inválido de memória quando possível.
- JavaScript: executar num worker/iframe isolado.
- SQL: sql.js (SQLite em WASM).
- RISC-V: simulador próprio no nível da ISA, reaproveitando o montador e o desmontador do meu simulador DE0-CV (ver trilha AOC).
- Verilog/SystemVerilog: meu simulador DE0-CV (ver trilha AOC).
- Arduino: ver trilha de Eletrônica, Arduino e Robótica.
- Java: runner opcional via API Judge0 com chave que eu colo em Configurações (salva só no localStorage, nunca no repositório). Sem chave: mostrar "execução indisponível", mas permitir ler a teoria e escrever código.

## Conteúdo (separado do código)
Todo conteúdo fica em /content, para que eu ou você adicionemos tópicos sem mexer no código. Ex.:
  content/linguagens/csharp/01-variaveis-e-tipos/teoria.md
  content/linguagens/csharp/01-variaveis-e-tipos/exercicios.json
  content/aed/listas-ligadas/teoria.md
  content/aoc/riscv/03-desvios/exercicios.json
  content/eletronica/arduino/02-botoes/teoria.md
  content/problemas-gerais/*.json
Defina e valide um schema (zod) e documente no README com um exemplo completo.

Teoria (Markdown estendido) com blocos interativos:
- trecho de código editável e executável;
- "preveja a saída" (eu digito a saída antes de revelar);
- quiz de múltipla escolha com explicação;
- completar lacuna no código;
- visualização embutida (algoritmos, memória, circuitos, processador, placa, robô);
- caixas de "erro comum" e comparação com outra linguagem ("em C seria assim").

Exercício: id, título, enunciado (Markdown), dificuldade (fácil/médio/difícil), tópico, linguagens permitidas, código inicial, casos de teste (stdin -> stdout esperado; alguns visíveis, outros ocultos), comparação tolerante a espaços/quebras de linha finais, dicas progressivas (uma por vez), solução de referência (liberada após acertar ou após N tentativas; registrar se vi a solução). Tipos especiais de correção: estado final de registradores/memória (RISC-V), vetores de teste de entradas/saídas ciclo a ciclo (Verilog, via simulador DE0-CV), estado do repositório (Git), DOM (Web), resultado de consulta (SQL), tabela preenchida (teste de mesa), sequência de estados dos pinos/componentes ao longo do tempo (Arduino), objetivo cumprido na arena (robótica), valores medidos (circuitos).
Problemas gerais: mesmo formato, sem linguagem fixa, com tags (strings, matemática, simulação, ordenação, recursão, grafos, programação dinâmica...).

Conteúdo inicial das linguagens:
- C#: variáveis e tipos; entrada/saída e conversões; condicionais; laços; métodos; arrays e List<T>; strings; classes e objetos; propriedades e encapsulamento; herança e polimorfismo; interfaces e classes abstratas; exceções; Dictionary e outras coleções genéricas; LINQ básico.
- Python: sintaxe e tipos; entrada/saída; condicionais; laços; funções; listas e tuplas; dicionários e conjuntos; strings; compreensões; recursão; classes; exceções; módulos úteis da biblioteca padrão.
- C: tipos e printf/scanf; condicionais e laços; funções e passagem por valor/referência; vetores e matrizes; strings em C; ponteiros e aritmética de ponteiros; alocação dinâmica; structs; arquivos; modularização (.h/.c, conceito).
- Pelo menos 4 exercícios por tópico (dificuldades variadas) e 15 problemas gerais.
- Script de validação que roda todas as soluções de referência e confere todas as saídas esperadas; rodar no CI.

## Motor de visualização (reutilizado em todas as trilhas)
- Cada algoritmo/processo é implementado como um gerador que emite "passos" (estado + linha de código atual + explicação do passo).
- Controles: play/pause, passo a frente, passo atrás, reiniciar, velocidade, e campo para eu inserir minha própria entrada (ou gerar aleatória, ordenada, invertida, quase ordenada).
- Painéis: desenho animado (SVG), pseudocódigo/código com a linha atual destacada (alternar entre pseudocódigo, C, Python e C#), variáveis atuais, contadores (comparações, trocas, acessos) e texto explicando o passo.
- Renderizadores genéricos: array em barras/caixas, matriz/tabela, pilha, fila, lista ligada, memória (pilha e heap com caixas e setas de ponteiros), árvore, grafo (layout automático), tabela de PD, árvore de chamadas recursivas, diagrama de tempo, forma de onda e gráfico de valores ao longo do tempo.
- Tudo deve funcionar no celular (toque, layout vertical).

## Trilha de Lógica de Programação
- Algoritmo e pseudocódigo, fluxogramas interativos (clicar e seguir o fluxo com valores), variáveis e tipos, operadores, condicionais, laços, teste de mesa (eu preencho a tabela de variáveis passo a passo e o site corrige), modularização.
- Lógica booleana: proposições, conectivos, tabelas-verdade (gerador interativo onde digito uma expressão e vejo a tabela), equivalências, De Morgan, aplicação em condicionais.

## Trilha de Análise de Algoritmos e Estruturas de Dados (AED)
Exercícios de implementação em C (principal), Python e C#.
Análise:
- Contagem de operações, modelo de custo, melhor/pior/caso médio.
- Notação assintótica O/Ω/Θ com gráfico interativo comparando O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ); exercícios "qual a complexidade deste código?".
- Recorrências: substituição, árvore de recursão (desenhada interativamente) e Teorema Mestre (calculadora explicada passo a passo).
- Invariantes de laço e prova de corretude; análise amortizada (vetor dinâmico dobrando de tamanho, animado).
- Medição empírica: rodar o algoritmo para vários n e plotar tempo × n, comparando com a curva teórica.
Estruturas e algoritmos:
- TAD e encapsulamento em C; visualização de memória com ponteiros em todos os tópicos de C.
- Lineares: vetor dinâmico; lista ligada simples, dupla, circular e com sentinela; pilha; fila e fila circular; deque. Aplicações: balanceamento de parênteses, notação polonesa, simulações.
- Busca: linear, binária (e variações: primeira/última ocorrência, busca na resposta).
- Ordenação: bubble, selection, insertion, shell, merge, quick (escolhas de pivô), heap, counting, radix; modo "corrida" comparando dois algoritmos lado a lado; estabilidade e in-place; limite inferior Ω(n log n) para ordenação por comparação.
- Recursão: pilha de chamadas animada, árvore de recursão, Fibonacci ingênuo vs memoizado, Hanói, backtracking (permutações, N-rainhas).
- Hashing: funções de hash, encadeamento vs endereçamento aberto (linear, quadrático, duplo), fator de carga e rehash.
- Árvores: binária e percursos, árvore binária de busca, AVL (rotações animadas), rubro-negra (visual), B-tree (conceito e visual), heap e fila de prioridade, trie, union-find.
- Grafos: representações, BFS, DFS, ordenação topológica, componentes, Dijkstra, Bellman-Ford, Prim/Kruskal; eu posso desenhar meu próprio grafo clicando.
- Técnicas: dois ponteiros, janela deslizante, prefix sum, guloso, divisão e conquista, programação dinâmica (tabela preenchendo célula a célula: mochila, LCS, troco).
- Cada tópico com quiz, exercícios de "qual o estado depois do passo X?" e exercícios de implementação corrigidos pelos runners.

## Trilha Web
- HTML, CSS e JavaScript com preview ao vivo num iframe sandbox. Correção por testes automáticos no DOM resultante (ex.: "existe um <form> com 2 inputs", "o botão muda o texto ao clicar", ".card tem display: flex") e por saída de console para JS puro.
- Tópicos — HTML: estrutura, semântica, formulários, tabelas, acessibilidade básica. CSS: seletores, box model, flexbox, grid, responsividade, variáveis. JS: fundamentos, DOM, eventos, fetch/async-await (com API simulada), módulos.
- Back-end simulado (o GitHub Pages não roda servidor): exercícios em JavaScript escrevendo handlers de rota estilo Express (req, res), testados com requisições falsas. Tópicos: HTTP e métodos, status codes, JSON, REST, validação, middleware, autenticação (conceito).
- SQL: trilha com bancos de exemplo pré-carregados, correção comparando o resultado da consulta.
- Guias "rode no seu PC" (só teoria passo a passo): o mesmo CRUD em Node+Express, Python (Flask) e C# (ASP.NET Minimal API).
- Projeto integrador opcional: pequena aplicação (front + API simulada + SQL) construída ao longo de vários exercícios.

## Guia de Git e GitHub
- Terminal interativo com git de verdade no navegador via isomorphic-git + sistema de arquivos em memória (lightning-fs), com comandos básicos de shell simulados (ls, cd, cat, mkdir, touch, echo > arquivo).
- Grafo de commits/branches atualizado em tempo real (renderizador de grafos do motor de visualização).
- Lições: o que é controle de versão; init, status, add, commit, log, diff; .gitignore; branch, switch/checkout, merge e conflitos (resolver um de verdade); restore, reset, revert; stash; remotos (clone, fetch, pull, push) simulados com um remoto local; fluxo no GitHub (fork, pull request, issues, README, GitHub Pages, GitHub Actions) em teoria ilustrada; boas mensagens de commit; SSH vs HTTPS e tokens (só teoria).
- Exercícios corrigidos pelo estado do repositório (ex.: "crie a branch feature, faça 2 commits nela e faça merge na main sem fast-forward").
- "Cola" de comandos pesquisável, com exemplos e erros comuns.

## Trilha de Arquitetura e Organização de Computadores (AOC)
Referências obrigatórias para alinhar o conteúdo com a disciplina:
- Meu simulador da placa DE0-CV: https://github.com/joao-terra-png/simulador-de0-cv (leia README.md e docs/DESENVOLVIMENTO.md). Ele já faz: síntese com Yosys (YoWASP) no navegador, simulação ciclo a ciclo validada contra o Icarus Verilog, placa DE0-CV completa (SW, KEY, LEDR, HEX0–HEX5, VGA), circuito gerado com valores ao vivo, formas de onda e VCD, $display no console, painel do processador RISC-V, montador RV32I validado contra o GNU, compartilhamento de projeto por link (#p=..., deflate + base64url) e modo offline.
- Labs da disciplina: https://github.com/menotti/aoc (usar como referência de ordem dos assuntos, convenções e estilo dos labs).
NÃO reimplemente o que o simulador já faz: reaproveite-o.

Representação de dados:
- Bases numéricas, conversões, complemento de 2, overflow, extensão de sinal, deslocamentos.
- Ponto flutuante IEEE 754: conversor interativo bit a bit (clicar nos bits e ver o valor), arredondamento, casos especiais.
- Caracteres (ASCII/UTF-8), endianness.

Lógica digital:
- Portas lógicas e álgebra booleana; editor de circuito simples clicável.
- Mapas de Karnaugh interativos (2 a 4 variáveis), com agrupamento e expressão minimizada.
- Combinacionais: mux, demux, decodificador, codificador, somadores (meio, completo, ripple-carry, carry-lookahead), comparador, ULA.
- Sequenciais: latch, flip-flops, registradores, registrador de deslocamento, contadores; diagramas de tempo.
- Máquinas de estados (Moore e Mealy): editor de diagrama que gera a tabela de transição e vice-versa.

Verilog/SystemVerilog na DE0-CV (integração com o simulador):
- Lições: módulos e portas, assign, always/always_comb/always_ff, blocking vs non-blocking, parâmetros, generate, hierarquia, enum/typedef/struct packed, FSM em HDL, divisores de clock, displays de 7 segmentos ativos em 0, VGA, memórias com $readmemh, testbenches e leitura de formas de onda. Respeitar o subconjunto de SystemVerilog aceito pelo Yosys, conforme documentado no README do simulador.
- Cada exercício de Verilog abre no simulador com o projeto pré-carregado (top.sv inicial + enunciado), usando o formato de link de compartilhamento que ele já suporta, embutido num iframe na página do exercício (com opção de abrir em tela cheia).
- Correção automática: projetar um "modo embutido" para o simulador, comandado pela plataforma via postMessage, com uma API pequena e versionada: carregar projeto, esconder partes da interface, definir entradas (SW/KEY), avançar N ciclos, ler saídas (LEDR/HEX) e sinais internos, receber erros de síntese. Essa mudança pertence ao repositório simulador-de0-cv: se você tiver acesso a ele nesta sessão, implemente lá num pull request separado (com testes, seguindo o docs/DESENVOLVIMENTO.md dele); se não tiver, escreva docs/API-SIMULADOR.md com a especificação completa para eu aplicar numa sessão daquele repositório. Enquanto o modo embutido não existir, os exercícios de Verilog funcionam com autoavaliação (checklist do que observar na placa).
- Exportar o exercício como .zip no formato dos labs (top.sv e demais arquivos, compatível com o DE0_CV.qsf) para gravar na placa real no laboratório, com guia passo a passo do Quartus.

Assembly RISC-V:
- Simulador próprio no nível da ISA (RV32I + extensão M) em TypeScript, reaproveitando sim/rvasm.js (montador, incluindo o linker script) e sim/rvdis.js (desmontador) do simulador DE0-CV (licença MIT, mesmo autor); manter a cópia idêntica e um teste que compare com o original, como o simulador já faz com o montador da disciplina.
- Interface: editor, montar/executar/passo/voltar passo, breakpoints, registradores com nomes da ABI (destacar o que mudou, alternar decimal/hex/binário), memória (.text, .data, pilha), PC, console.
- E/S compatível com o que os labs usam (verificar no simulador e em menotti/aoc); se os labs usarem E/S mapeada em memória, simular os mesmos endereços.
- Decodificador interativo de instruções: digito uma instrução e vejo o formato (R/I/S/B/U/J) bit a bit, e vice-versa.
- Lições: registradores e convenção de nomes, aritmética e lógica, load/store, desvios e laços, vetores, strings, funções e convenção de chamada, uso da pilha, recursão em assembly, tradução C → assembly lado a lado.
- Botão "rodar no processador da placa": abre o programa no simulador DE0-CV junto com o processador dos labs, quando aplicável.
- Correção pelo estado final de registradores/memória e pela saída.

Organização do processador:
- Datapath monociclo animado: escolho uma instrução e vejo os caminhos e sinais de controle ativos destacados.
- Multiciclo (conceito) e pipeline de 5 estágios: diagrama de tempo gerado a partir do meu código RISC-V, hazards de dados e de controle, forwarding, stalls, predição de desvio.
- Hierarquia de memória: simulador de cache (mapeamento direto, associativo por conjunto, totalmente associativo; LRU/FIFO; write-through/write-back) mostrando hits/misses para uma sequência de endereços ou para os acessos do meu programa RISC-V.
- Memória virtual e TLB (conceito com visualização), desempenho (CPI, tempo de CPU, lei de Amdahl, calculadoras interativas), E/S e interrupções (conceito).

## Trilha de Eletrônica, Arduino e Robótica
Circuitos elétricos:
- Simulador próprio de circuitos (análise nodal modificada) para circuitos DC e transientes RC/RL simples: monto o circuito clicando (fonte, resistor, capacitor, indutor, LED, diodo, chave, potenciômetro, transistor como chave) e vejo tensões e correntes ao vivo, com fluxo de corrente animado, multímetro virtual e osciloscópio simples. Para circuitos mais avançados, link para o CircuitJS (Falstad).
- Lições: tensão, corrente, resistência e lei de Ohm; potência; série e paralelo; leis de Kirchhoff; divisor de tensão; resistor para LED (calculadora); capacitores e carga RC; diodos; transistor como chave; PWM; pull-up/pull-down; leitura de código de cores de resistores (interativo); protoboard (como as trilhas são ligadas, com visual interativo).

Arduino:
- Simulação no nível da API: compilar o sketch com o compilador de C++ em WebAssembly contra uma biblioteca Arduino simulada (pinMode, digitalWrite/Read, analogWrite/Read, delay, millis, Serial, attachInterrupt, tone, Servo, LiquidCrystal), ligada a componentes virtuais e a um relógio simulado (para delay/millis funcionarem sem travar a página).
- Avaliar também, como alternativa mais fiel, simular o ATmega328P com avr8js (MIT); só adotar se houver forma viável de compilar para AVR no navegador. Documentar a decisão.
- Componentes visuais com @wokwi/elements (MIT): Arduino Uno, LEDs, LED RGB, botões, potenciômetro, LDR, buzzer, servo, LCD 16x2, display de 7 segmentos, sensor ultrassônico HC-SR04, sensor de temperatura, motor DC com ponte H. Ligação por pinos via menu (sem desenhar fios na primeira versão; desenho de fios é melhoria futura).
- Monitor serial e plotter serial (gráfico) simulados.
- Lições: estrutura setup/loop, saídas digitais (pisca LED), entradas e debounce, analógico e mapeamento de valores, PWM, serial, millis vs delay (multitarefa sem bloquear), interrupções, máquina de estados (semáforo), servo, display, sensores, motores e ponte H, projetos integradores (alarme, termômetro, jogo de reação).
- Correção pela sequência de estados dos pinos/componentes e pela saída serial ao longo do tempo simulado.
- Hardware real (Chrome/Edge, Web Serial): monitor e plotter serial conectando a um Arduino de verdade. Gravar sketches numa placa real pelo navegador fica como extra, só se for viável.

Robótica:
- Simulador 2D (canvas) de robô com tração diferencial: dois motores, encoders, sensores infravermelhos de linha, sensor ultrassônico frontal, para-choque; física simples com atrito e ruído configurável nos sensores.
- Programado com a mesma API do Arduino (e opcionalmente em Python/JavaScript).
- Arenas: seguir linha, desviar de obstáculos, labirinto, estacionar, coletar objetos; editor de arena para eu criar as minhas.
- Lições: controle liga/desliga, controle proporcional e PID (sliders para Kp, Ki, Kd e gráfico do erro em tempo real), máquinas de estados, odometria, resolução de labirinto (seguir parede, flood fill — ligando com BFS da trilha de AED).
- Correção por objetivo cumprido na arena (tempo, colisões, percurso), com replay da execução.

## Estatísticas
Registrar cada submissão: exercício, trilha/linguagem, status, tempo de execução, tempo gasto, nº de tentativas, uso de dica/solução e o código enviado.
Painel:
- taxa de acerto por trilha, linguagem e tópico;
- média de tentativas até acertar;
- distribuição dos tipos de erro (compilação, resposta errada, exceção, tempo esgotado);
- calendário de atividade estilo GitHub e sequência de dias;
- tópicos mais fracos e seção "Revisar hoje" (repetição espaçada simples);
- histórico de cada exercício com meu código de cada tentativa.
Tudo isso cobre automaticamente todas as trilhas.
Exportar/importar todos os dados em JSON (backup e troca entre PC e celular) e exportar as soluções aceitas em .zip organizado por trilha/tópico.

## Interface e temas
- Padrão: limpa, elegante e direta; no máximo 2 cliques da tela inicial até um exercício. Tela inicial com "Continuar de onde parei", "Revisar hoje" e as trilhas.
- Responsiva: no celular, teoria e quiz em tela cheia e editor em aba separada; no desktop, enunciado e editor lado a lado.
- Temas por design tokens (CSS variables): Claro, Escuro e Aero (Frutiger Aero, ~2008–2012: vidro translúcido, gradientes azul-céu e verde, brilhos, cantos arredondados, bolhas/natureza sutis). Todo componente, inclusive visualizações, simuladores e arenas, usa os tokens.

## Fases (uma por sessão)
0. Setup, deploy no Pages, docs/ESPECIFICACAO.md, CLAUDE.md, PROGRESSO.md e protótipos dos runners de Python, C# e C/C++ (clang em WASM). Relatório: funcionou?, tamanho do download, tempo da primeira execução.
1. Trilhas, teoria interativa e exercícios de Python com correção automática.
2. Runner de C# e conteúdo de C#.
3. Problemas gerais, estatísticas, exportar/importar.
4. Motor de visualização + trilha de Lógica de Programação.
5. Linguagem C + AED parte 1: análise, visualização de memória, estruturas lineares, busca e ordenação.
6. AED parte 2: recursão, hashing, árvores, heaps, grafos e técnicas (incl. programação dinâmica).
7. Tema Aero completo.
8. Configurações completas do editor + autocomplete das camadas 1 e 2.
9. Trilha Web (HTML/CSS/JS com preview e testes de DOM).
10. Guia de Git interativo.
11. SQL + back-end simulado + guias "rode no seu PC".
12. AOC parte 1: representação de dados, lógica digital (K-maps, circuitos, FSM) e simulador RISC-V (reaproveitando rvasm/rvdis) com suas lições.
13. AOC parte 2: integração com o simulador DE0-CV (iframe + link de projeto; especificação/implementação do modo embutido) e lições de Verilog/SystemVerilog com exportação para os labs.
14. AOC parte 3: datapath monociclo, pipeline, simulador de cache, desempenho.
15. Eletrônica: simulador de circuitos e lições.
16. Arduino: protótipo da compilação/simulação (relatório antes de seguir), componentes virtuais, lições, monitor serial (simulado e Web Serial).
17. Robótica: simulador 2D, arenas, PID e lições.
18. "Modo Carreira 2010" (opcional, não pode atrapalhar o modo de estudo): desktop estilo Windows 7 onde os problemas gerais chegam como e-mails/tickets de clientes, com XP e cargos (estagiário → sênior) calculados a partir das estatísticas reais.
19. Java via Judge0, autocomplete semântico de Python e C#, "Visualizar meu código Python" (execução passo a passo via sys.settrace no Pyodide, estilo Python Tutor), desenho de fios no Arduino.

## Qualidade
- Componentes pequenos; testes com Vitest para o comparador de saída, o schema de conteúdo, o cálculo das estatísticas, os geradores de passos dos algoritmos (estado final deve bater com o resultado correto), o simulador RISC-V (suíte por instrução), o simulador de circuitos (comparar com valores calculados à mão) e a biblioteca Arduino simulada.
- README explicando como rodar, fazer deploy e adicionar tópicos/exercícios/visualizações.
- Sem dependências desnecessárias; comentários curtos nas decisões importantes; registrar licenças das bibliotecas usadas no README.
