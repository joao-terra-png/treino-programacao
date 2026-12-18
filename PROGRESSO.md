# Progresso

> Leia também `CLAUDE.md` (arquitetura e decisões) e `docs/ESPECIFICACAO.md` (pedido original).

## Fase atual

**Fase 18 concluída** (PR aberto em 2026-12-17). **Próxima: Fase 19** (ver `docs/ESPECIFICACAO.md`).

**Ajuste depois da Fase 10:** o mapa de linhas da tela inicial foi redesenhado: cada trilha na sua fileira, ramos por
baldeações, nome no fim da linha; nada se sobrepõe, já contando AOC e Eletrônica (prévia em
`docs/redesign/mapa-todas-as-linhas.png`).

## Ideias pedidas depois da Fase 7 (onde cada uma entra)

- ~~Fase 8: teoria sem o vão à direita e sons no player das visualizações~~ (feitas na Fase 8).
- ~~Fase 13: exercícios com vários arquivos e o botão "Rodar no processador da placa"~~ (feitos na Fase 13).
- **Fase 21 (nova, depois da 20): trilha de Segurança (cybersec).** Tudo simulado no navegador, contra alvos de mentira criados para
  o exercício, nunca contra sistemas reais. A primeira lição é ética e lei: só atacar com autorização (Lei 12.737/2012, LGPD).
  - **Criptografia**: César, Vigenère e XOR; base64 não é criptografia; hashes, sal e senhas.
  - **Web (OWASP Top 10)** em apps vulneráveis de propósito, reaproveitando o iframe da Fase 9 e o sql.js da Fase 11: SQL injection,
    XSS, IDOR e CSRF, sempre com a correção (consulta preparada, escapar a saída).
  - **Redes**: TCP/IP, portas, cabeçalhos HTTP, um visualizador de pacotes simulado e um "nmap" de mentira no terminal.
  - **Linux**: permissões, `find` e `grep`, estendendo o shell simulado da Fase 10 (`src/git/sessao.ts`).
  - **Binário e reversing**: estouro de pilha na memória simulada de C (decisão 24) e no simulador RISC-V da Fase 12, e leitura de
    assembly com o rvdis.
  - **Forense básica**: metadados e esteganografia simples.
  - **Modo CTF**: desafios com flags `LC{...}` nas categorias web, crypto, rev, pwn, forense e misc, e um placar local. No **Modo
    Carreira** (Fase 18) vira chamados de "pentest autorizado" de clientes fictícios (encaixe: `tipo: "pentest"` em
    `content/carreira/chamados.json`, decisão 108).
  - **Referências externas** (só links, sem integração): TryHackMe (salas guiadas para iniciantes), Hack The Box (Academy e
    máquinas), CTFtime (calendário de CTFs e times), picoCTF, OverTheWire (Bandit, para Linux), PortSwigger Web Security Academy,
    OWASP Juice Shop e CryptoHack.
  - No mapa, uma linha `seguranca` nova (sigla e cor nos tokens), saindo de Web e com baldeação para AOC: acrescentar a `LINHAS` em
    `src/inicio/MapaLinhas.tsx` e a `TRILHAS` só quando a fase chegar.
- **Fase 20 (nova, depois da 19): detalhes e curiosidades**, tudo desligável e sem atrapalhar o estudo:
  - um **mascote original** (nada do Clippy, que é da Microsoft) que aparece no canto com frases prontas e dicas curtas;
  - **curiosidade do dia** num gadget (história e manias das linguagens), de uma lista revisada no repositório;
  - **bilhete de metrô carimbado** a cada tópico concluído e um cartão da linha ao terminar a trilha;
  - **conquistas** (primeiro "Olá, mundo", 7 dias seguidos, resolver sem dicas, coruja depois da meia-noite…), calculadas
    das submissões como as estatísticas;
  - **"quilômetros de linha"**: as linhas de código enviadas viram distância percorrida;
  - **protetor de tela** de bolhas e aurora depois de alguns minutos parado (respeita `prefers-reduced-motion`);
  - **easter eggs**: página 404 "Esta estação não existe", respostas engraçadas na busca (ex.: `sudo`).

## Fases concluídas

### Fase 18 — Modo Carreira 2010 (2026-12-17)

- **Opcional**: Configurações → Modo Carreira (desligado por padrão) põe o atalho na lateral; desligado, nada muda na moldura nem no
  estudo. Proposta visual aprovada antes (capturas em `docs/redesign/carreira-*.jpg`).
- **`#/carreira`**: caixa de entrada dentro da janela Aero, com crachá (cargo, XP, barra até o próximo cargo e "De onde vem o XP"),
  pastas (Caixa de entrada, Resolvidos, Ainda não chegaram), lista e painel de leitura; no celular, a lista e depois o chamado na
  tela toda. **Atender chamado** abre `#/carreira/:chamado/atender`, a tela de exercício comum com o mesmo registro do problema.
- **18 chamados** (`content/carreira/chamados.json`), um por problema geral, de clientes fictícios de 2010.
- **XP e cargos** das submissões (`src/dados/carreira.ts`, testado): Estagiário, Júnior (300), Pleno (1.500), Sênior (5.000).
- **Encaixe da Fase 21**: o campo `tipo` dos chamados (hoje só `"problema"`) recebe o `"pentest"`.
- **Ficou de fora**: aviso de promoção (balão ou som) e e-mails de resposta do cliente depois de resolver; data "do jogo" que
  avança com o aluno (as datas são fixas no arquivo).
- **Decisões novas**: 105–108 no `CLAUDE.md`.

### Fase 17 — Robótica: simulador 2D, arenas, PID e lições (2026-12-12)

- **Mundo do robô** (`src/robotica/`, puro e testado): tração diferencial com atraso e zona morta dos motores, cinco sensores de
  linha analógicos, ultrassom em cone, para-choque, encoders (40 bordas por volta), batidas, objetos, chegada, vaga, ruído com
  semente e o rastro para o replay. Arenas em texto (`arena.ts`: `arena`, `inicio`, `linha`, `parede`, `caixa`, `objeto`,
  `chegada`, `vaga`, `tempo`, `ruido`, `objetivo`).
- **Programado com o Arduino da Fase 16**: a biblioteca `Robo.h` (pinos de um kit com ponte H L298N) e o mundo ligado à placa
  simulada (`robo-placa.ts`); `run('arduino', sketch, arena)` devolve o rastro em `RunResult.robo` (decisão 101).
- **Página `#/robotica`** (Ferramentas): 5 arenas prontas com um sketch que resolve cada uma (seguir a linha, desviar, labirinto,
  estacionar, coletar), "Minha arena" com o editor (parede, caixa, linha, objeto, início, chegada, vaga, apagar, grade, texto),
  replay com velocidade, objetivos (clique para ir ao instante), sensores de cada instante e o monitor serial/plotter.
- **Blocos da teoria** `:::robo` (sketch + arena) e `:::pid` (sliders Kp/Ki/Kd/base e o gráfico do erro, recalculados na hora).
- **Correção nova `robo`** (`TelaRobo`, abas Enunciado/Código/Arena): o sketch roda em cada arena do exercício e passa quando
  cumpre os objetivos; as ocultas só no envio. Submissões com linguagem `arduino`.
- **6 tópicos novos na trilha `eletronica`** (28–33, 24 exercícios): o robô e seus sensores, controle liga/desliga, P e PID,
  máquinas de estados no robô, odometria e labirintos (mão esquerda e busca em largura no mapa).
- Validador: a solução de cada exercício cumpre os objetivos, o código inicial não; os blocos `:::robo` rodam; as arenas
  prontas da página cumprem os seus objetivos.
- **Ficou de fora**: modo ao vivo do robô (o replay faz esse papel), programar o robô em Python/JavaScript (opcional na
  especificação), física com inércia e atrito lateral, sensores laterais. O PID não fica instável de verdade nesta física
  (os sensores 6 cm à frente amortecem): com Kp alto o erro só troca de sinal a toda hora, e o D acalma isso.
- **Decisões novas**: 101–104 no `CLAUDE.md`.

### Fase 16 — Arduino: placa simulada, monitor serial e lições (2026-12-11)

- **Protótipo e relatório** (`docs/fase16-prototipo-arduino.md`, aprovado): o sketch compila no clang do site contra um `Arduino.h`
  nosso e roda numa placa simulada na API (decisão 96); avr8js ficou de fora.
- **Simulador** (`src/arduino/`): pinos digitais, PWM, ADC, `Serial` (print, read, parseInt, readStringUntil), `millis`/`micros`,
  `delay`, interrupções externas, `pulseIn`, `tone`, `random`, `map`/`constrain`/`bitRead`, `String`, `Servo` e `LiquidCrystal`;
  protótipos gerados como na IDE. Modo rápido (relógio simulado) e modo ao vivo com JSPI (reprodução de 10 s sem JSPI).
- **Página `#/arduino`** (Ferramentas): editor, exemplos, componentes em texto (LED, RGB, botão, potenciômetro, LDR, LM35, buzzer,
  servo, LCD 16x2, 7 segmentos, ultrassom, motor com ponte H; desenhos do `@wokwi/elements`), velocidade, monitor serial com envio,
  plotter e o monitor da **placa de verdade** pelo Web Serial (Chrome/Edge).
- **Bloco da teoria** `:::arduino` e linguagem `arduino` no `executar`/`preveja` (a entrada é o roteiro) e no Laboratório.
- **Correção nova `arduino`** (`TelaArduino`, abas Enunciado/Código/Placa): cenários com roteiro, linhas do tempo comparadas com a
  solução (decisão 99). Submissões com linguagem `arduino` (`.ino` no zip, aceita no backup).
- **14 tópicos novos na trilha `eletronica`** (14–27, 56 exercícios): primeiro sketch, saídas digitais, botões e debounce, entradas
  analógicas, analogWrite, serial, millis, interrupções, máquinas de estado, servo, displays, sensores, motores e projetos.
- Validador: compila e roda a solução de cada cenário, confere componentes e roteiros, roda os blocos `:::arduino`.
- **Ficou de fora**: emulação do ATmega (avr8js), I2C/SPI (LCD por I2C, sensores digitais), física do motor (só o sentido e a
  velocidade), tempo de cada instrução, gravar na placa pelo site.
- **Decisões novas**: 96–100 no `CLAUDE.md`.

### Fase 15 — Eletrônica: simulador de circuitos e lições (2026-12-11)

- **Simulador de circuitos próprio** (`src/eletronica/`, puro e testado): análise nodal modificada em DC e no tempo (RC, RL, PWM),
  fonte, onda quadrada, resistor, capacitor, indutor, diodo, LEDs de 5 cores, chave, potenciômetro, transistor NPN, terra e rótulos;
  avisos de curto e de LED acima de 20 mA.
- **Página `#/circuitos`** ("Simulador de circuitos", nas Ferramentas): desenhar arrastando sobre a grade, fios coloridos pela tensão,
  pontos da corrente andando, multímetro da peça (com o valor editável), ponta de prova, osciloscópio (2 traços), velocidade do
  tempo, o circuito em texto e 9 exemplos.
- **Blocos da teoria** `:::eletrico`, `:::cores-resistor`, `:::protoboard` e `:::led`.
- **Correção nova `medidas`** (monte o circuito; a correção mede) e a `simulacao` com os simuladores `circuito`, `cores` e
  `protoboard` (calcule; o circuito fica vivo depois de responder). Linguagem nova `circuito` nas submissões (`.txt` no zip).
- **Trilha nova `eletronica`** ("Eletrônica, Arduino e Robótica", 13 tópicos, 53 exercícios): lei de Ohm, potência, código de cores,
  protoboard, série e paralelo, Kirchhoff, divisor de tensão, resistor do LED, capacitores e RC (com o indutor), diodos, transistor
  como chave, PWM, pull-up e pull-down.
- Validador: a solução dos `medidas` precisa passar e as `pecas` existir; avisa se o circuito inicial já passa; os circuitos dos
  blocos precisam simular.
- Também: o backup passou a aceitar submissões em `verilog` (faltava no schema da importação desde a Fase 13).
- **Decisões novas**: 89–95 no `CLAUDE.md`.

### Fase 14 — AOC parte 3: datapath monociclo, pipeline, cache e desempenho (2026-12-11)

- **Simulações puras e testadas** (`src/organizacao/`): `rastro.ts` (o programa rodado na CPU do site, instrução por instrução),
  `datapath.ts` (sinais de controle com os nomes do Harris & Harris dos labs e o valor de cada fio), `pipeline.ts` (5 estágios,
  forwarding ligável, load-use, desvio resolvido no EX, predição parar/não tomado/1 bit/2 bits; ciclos do multiciclo do lab 10),
  `cache.ts` (direto, n vias e totalmente associativa; LRU/FIFO; write-back/write-through; 3 Cs) e `desempenho.ts` (tempo de CPU,
  CPI de uma mistura, Amdahl).
- **Página `#/processador`** ("Processador e memória", nas Ferramentas da lateral): um programa e quatro abas (caminho de dados
  desenhado em SVG, diagrama do pipeline, cache passo a passo, desempenho com a comparação monociclo/multiciclo/pipeline).
- **Blocos da teoria** `:::datapath`, `:::pipeline`, `:::cache` e `:::desempenho` (pedaço lazy).
- **Correção nova `simulacao`** (`TelaSimulacao`): perguntas que a simulação responde (sinais, ciclos, bolhas, H/M, AMAT, CPI…),
  com o simulador ao lado. A tela de perguntas saiu da `TelaEstado` para `TelaPerguntas` (as duas usam). E o item **`bolhas`** no
  `conferir` dos exercícios `riscv` (reordenar instruções para tirar bolhas).
- **6 tópicos novos na trilha `aoc`** (28–33, 30 exercícios): caminho de dados, multiciclo e pipeline, conflitos e predição,
  cache, associatividade e escrita, desempenho.
- Validador: as perguntas de simulação precisam ter resposta; os programas dos blocos precisam rodar; configurações de cache,
  endereços e misturas precisam ser válidos.
- **Decisões novas**: 82–88 no `CLAUDE.md`.

### Fase 13 — AOC parte 2: SystemVerilog no simulador da DE0-CV e exercícios com vários arquivos (2026-12-11)

- **Integração com o simulador DE0-CV** (`src/de0/`): iframe no modo embutido que ele já tinha (protocolo `de0: 1`), botão "Abrir
  no simulador" com o link de projeto `#p=` e **.zip do lab** (projeto do Quartus com os pinos do `DE0_CV.qsf` dos labs e um LEIAME
  com Quartus, Makefile dos labs e Icarus Verilog).
- **Correção `verilog` por vetores de teste** ciclo a ciclo (`rodarVetores`), com a tela `TelaVerilog` (abas Enunciado/Código/Placa
  no celular; "Rodar na placa", Testar, Enviar) e o bloco `:::placa` na teoria.
- **7 tópicos novos na trilha `aoc`** (21–27, 24 exercícios): primeiros passos, lógica combinacional (`always_comb`, displays),
  sequencial (`always_ff`, reset, divisor com `` `ifdef SIM ``), hierarquia de módulos (vários arquivos, parâmetros, testbench),
  máquinas de estados (`enum`, detecção de borda), memórias (`$readmemh`, banco de registradores) e o guia "Da simulação para a
  placa" (Quartus, testbench no PC, VGA).
- **Exercícios com vários arquivos** (pacotes, `src/conteudo/arquivos.ts`): editor com abas (`EditorArquivos`: tipo do arquivo,
  "pronto" só de leitura, ponto vermelho onde há erro, troca para a aba do erro), clang com vários `.c`/`.h`, Roslyn com uma árvore
  por arquivo (mensagens com o nome do arquivo), zip das soluções com pasta. Novos: 3 em C (modularização) e 2 em C# (herança).
- **Botão "Processador da placa"** no simulador RISC-V: abre o simulador DE0-CV com o programa num **processador RV32I de ciclo
  único escrito para o site** (`src/de0/soc/`), com a E/S dos labs; avisa da extensão M e das ecalls de console. O validador o
  compara com a CPU do site instrução por instrução em 4 programas.
- Testes novos: pacotes, link, vetores, qsf, processador, bloco `placa`, regras do schema, erros do ligador.
- **Decisões novas**: 74–81 no `CLAUDE.md`.

### Fase 12 — AOC parte 1: representação de dados, lógica digital e simulador RISC-V (2026-12-11)

- **Trilha `aoc`** (20 tópicos, 85 exercícios), saindo de C no mapa: bases, inteiros com sinal, IEEE 754, caracteres e
  endianness; portas e álgebra booleana, mapas de Karnaugh, circuitos combinacionais e sequenciais, máquinas de estados; e RISC-V
  (primeiros passos, codificação, aritmética, load/store, desvios, vetores, strings, funções, pilha e recursão, E/S mapeada em
  memória, de C para Assembly).
- **Simulador RISC-V** (`src/riscv/`): o **rvasm/rvdis do simulador DE0-CV** (cópia em `src/riscv/vendor/`, MIT), com a extensão M
  acrescentada e strings UTF-8; CPU RV32IM própria com o mapa de memória dos labs (código em 0x0, E/S de 0x100 a 0x1FF, `.data` em
  0x200, pilha em 0x10000), ecalls do RARS, passo, voltar, breakpoints, registradores em decimal/hexa/binário, memória com rótulos
  e a placa (LEDs, displays, chaves e botões). Página livre `#/riscv` com o simulador, o **decodificador de instruções** (clicar nos
  bits muda a instrução) e uma cola pesquisável. Também no Laboratório.
- **Lógica digital** (`src/digital/`): mapa de Karnaugh com don't cares e a SOP mínima (Quine-McCluskey, porte do boolmin, MIT);
  editor de circuitos clicável (portas, fios, valores ao vivo, tabela-verdade, modo texto); editor de máquinas de estados (Moore e
  Mealy, diagrama e tabela sincronizados, simulação por sequência); conversores de bases, IEEE 754 e bytes. Circuitos sequenciais
  (latch SR, flip-flop D, contador, registrador de deslocamento) viraram **visualizações** com linha do tempo e exercícios de estado.
- **Correções novas** (`TelaAoc.tsx`): `riscv` (estado final de registradores/memória/placa contra a solução de referência, no
  estado do exercício e em variações ocultas), `expressao` (a função certa; mostra se é mínima), `circuito` (tabela-verdade, portas
  permitidas e número máximo) e `fsm` (comportamento equivalente).
- **Blocos novos da teoria**: `riscv`, `decodificador`, `karnaugh`, `circuito`, `fsm`, `bases`, `ieee754`, `bytes`.
- Validador: roda as soluções e os blocos de RISC-V e de lógica digital; avisa se uma variação não muda o estado conferido ou se o
  código inicial já passa. Testes novos (montador, CPU, ecalls, correções, Quine-McCluskey, circuitos, FSM, representação).
- **Decisões novas**: 66–73 no `CLAUDE.md`.

### Fase 11 — SQL, back-end simulado e guias "rode no seu PC" (2026-12-10)

- **Dentro da trilha Web** (a especificação põe back-end e SQL na Web; nenhuma linha nova no mapa): 17 tópicos novos, de 33.
- **Back-end simulado** (tópicos 17–23: HTTP, JSON, códigos de status, REST/CRUD, validação, middleware, autenticação):
  o aluno escreve um servidor **Express** de verdade (`import express from 'express'`); uma simulação autocontida
  (`src/runners/express-simulado.ts`) entra no lugar do pacote no runner de JavaScript. As requisições vêm da entrada, uma por
  linha (`POST /tarefas {"titulo":"x"}`, cabeçalhos nas linhas recuadas logo abaixo) e cada resposta sai como
  `POST /tarefas → 201 {...}`. Rotas com `:params`, `req.query`, `express.json()` (JSON inválido → 400), middlewares, tratadores
  de erro (4 parâmetros), 404 e 500 padrão, "Cannot set headers after they are sent" e aviso de requisição sem resposta.
  Os exercícios usam a correção comum por saída (requisições → respostas). Autocomplete do Express em português (tipos em
  `src/editor/tipos-express.ts` no LanguageService). 31 exercícios.
- **SQL** (tópicos 24–30: SELECT, filtros e ordem, agregação, junções, subconsultas e CASE, INSERT/UPDATE/DELETE, CREATE
  TABLE): runner novo com **sql.js 1.17 (SQLite em WebAssembly)** num worker, carregado só quando usado (o `.wasm` vem do jsDelivr,
  em cache). Resultado em tabela desenhada com caixas, mensagens de DML ("2 linhas alteradas."), erros com a linha e uma
  explicação em português, e comandos de ponto (`.banco loja`, `.tabelas`, `.esquema`). Dois bancos de exemplo
  (`content/bancos/loja.sql`, `escola.sql`).
- **Correção `"sql"`** (`TelaSql.tsx`, `correcao-sql.ts`): compara a última tabela da consulta do aluno com a da solução no banco
  do exercício e em **variações ocultas** (o banco com outros dados, contra respostas "decoradas"); nomes de coluna não contam e a
  ordem só conta quando a solução tem `ORDER BY`. Exercícios que mudam dados ou criam tabelas usam `conferir` (uma consulta que o
  corretor roda depois). As tabelas do banco (colunas, tipos, chaves) aparecem no enunciado. 33 exercícios.
- **Guias "rode no seu PC"** (tópicos 31–33, `"guia": true`, só teoria): o mesmo CRUD de tarefas em Node+Express, Python+Flask e
  C#+ASP.NET Minimal API, com instalação, `curl.exe` no Windows, erros comuns e "E o banco?" (SQLite com parâmetros, contra injeção
  de SQL). O guia conta como estação concluída ao ser lido.
- **SQL como linguagem** em todo lugar: editor (realce do SQLite e autocomplete), blocos `executar` da teoria (a entrada é a
  "preparação do banco"), Laboratório (3 exemplos) e backup (`.sql` no zip).
- Validador: roda as soluções de SQL no sql.js do Node e o Express simulado no Chrome; avisa se a solução não devolve linhas, se uma
  variação não muda o resultado e se o código inicial passa. Trilha Web: 131 exercícios, 80 blocos.
- Testes novos (núcleo do SQL: tabelas, mensagens, erros, comandos de ponto, comparação; Express simulado): 446 no total.
- **Decisões novas**: 59–65 no `CLAUDE.md`.

### Fase 10 — Guia de Git interativo (2026-12-10)

- **Terminal com Git de verdade** (`src/git/`): isomorphic-git 1.45 num sistema de arquivos em memória (`fs-memoria.ts`) e um
  shell simulado (`sessao.ts`: `ls`, `cd`, `pwd`, `cat`, `echo > / >>`, `touch`, `mkdir -p`, `rm -r`, `mv`, `cp`, `nano`, `&&`,
  `||`, `;`, aspas e `*`). O Git (`git.ts`) traduz a saída para o português e cobre init, config, status (`-s`, à frente/atrás),
  add, rm, commit (`-a`, `--amend`, vários `-m`), log (`--oneline`, `--all`, `-n`, `-p`, `--author`, por arquivo), show
  (`rev:arquivo`), diff (`--staged`, entre commits), branch, switch, checkout, restore, reset (soft/mixed/hard), revert, merge
  (avanço rápido, `--no-ff`, `--ff-only`, conflitos de verdade com marcadores, `--abort`), stash, tag, remote (add, set-url,
  rename…), clone, fetch, pull e push (recusa sem `-f` quando o remoto andou). O "GitHub" é simulado: repositórios *bare* em
  `/github/usuario/repo.git`, acessados por URL HTTPS ou SSH.
- **Grafo de commits ao vivo** (`src/visualizacao/GrafoCommits.tsx`, layout em `grafo.ts`): faixas coloridas, merge com dois pais,
  rótulos de ramos/HEAD/origin/tags; ao lado, o grafo do remoto e os arquivos com o estado (salvo, no stage, modificado, não
  rastreado, conflito). O editor `nano` abre na própria tela (Ctrl+S salva). Atalhos de teclas no celular.
- **Trilha de Git** (`content/git/`, linha vermelha no mapa saindo de Lógica, depois da Web na ordem de estudo): 12 estações —
  controle de versão e terminal; primeiros commits; histórico (log, show, diff); .gitignore; ramos; merge e conflitos; desfazendo
  (restore, reset, revert); stash; remotos; fluxo no GitHub (fork, PR, issues, README, Pages, Actions — teoria ilustrada);
  mensagens de commit; SSH, HTTPS e tokens. **57 exercícios** (4–5 por tópico, fácil a difícil) e 23 blocos interativos
  (`:::terminal`, preveja com ```git, quizzes).
- **Correção pelo estado do repositório** (`correcao: "git"`, `TelaGit.tsx`, `verificar.ts`): uma preparação oculta monta o
  cenário (até colegas que enviam commits ao "GitHub"); as verificações olham commits, ramos, pais dos merges, arquivos em cada
  commit, stage, stash, remotos e o que chegou ao GitHub. O rascunho é a lista de comandos e edições, refeita ao abrir a página
  (o relógio dos commits é fixo, então os hashes se repetem). A submissão guarda os comandos (linguagem `git`): progresso,
  estatísticas, histórico e backup funcionam sem mudança.
- **Guia de Git** (`#/git`, na lateral e no topo da trilha): terminal livre com um repositório de exemplo (ramo `feature` e remoto)
  e a **cola de comandos** pesquisável (sem acento), com exemplos que vão para o terminal num clique e os erros comuns.
- **`git` como linguagem** dos runners (`git-host.ts`): blocos `executar`/`preveja` com ```git rodam o script como `bash -e`; também
  no Laboratório. isomorphic-git, o terminal e o grafo só baixam onde são usados (≈ 80 KB gzip).
- **Validador**: roda as soluções de Git no mesmo motor (Node), confere que são aceitas e avisa se a preparação sozinha já passa.
  Total do site: 537 exercícios, 834 soluções e 428 blocos, tudo certo.
- Testes novos (motor do Git: commits, merge e conflitos, desfazer, stash, remotos, shell; diff; layout do grafo; correção; cola;
  schema e teoria): 427 no total.
- **Decisões novas**: 50–57 no `CLAUDE.md`.

### Fase 9 — Trilha Web e camada 2 do autocomplete (2026-12-09)

- **Trilha Web** (`content/web/`, linha roxa no mapa saindo de Lógica, depois de AED na ordem de estudo): 16 estações —
  estrutura HTML, HTML semântico, formulários, tabelas, acessibilidade, seletores CSS, box model, flexbox, grid, responsividade,
  variáveis CSS, fundamentos de JavaScript, DOM, eventos, fetch e async, módulos. **67 exercícios** (4–5 por tópico, fácil a
  difícil) e teoria com prévia ao vivo, quizzes, preveja e lacuna.
- **Prévia ao vivo** (`src/components/Previa.tsx`): a página roda num iframe isolado (`sandbox="allow-scripts allow-forms"`),
  atualiza 0,4 s depois de parar de digitar, com largura Inteira/768/375, "Recarregar" e o console da página (log, avisos, erros
  com a linha e explicação em português). Laço infinito para em 1 s com a linha do laço, sem travar o site. Links externos não
  saem da prévia. `alert`/`prompt` viram console/entrada.
- **Correção pelo DOM** (`correcao: "dom"`, `TelaWeb.tsx`, `correcao-dom.ts`): cada verificação roda numa página nova e confere
  elementos, estilos calculados, cliques, digitação, envio de formulário, `fetch` e larguras de tela (responsividade). Errar mostra
  o que foi encontrado, não a resposta. "Conferir" não grava; "Enviar" grava uma submissão normal (linguagem `html`): progresso,
  estatísticas, histórico, revisão e backup funcionam sem mudança.
- **JavaScript de console** (`js.worker.ts`, `js-nucleo.ts`): exercícios com entrada/saída como as outras linguagens (`prompt()`
  lê a entrada), `import`/`export`, `await` no topo, timers e `fetch`. Também no Laboratório (exemplos de JavaScript e HTML).
- **API REST simulada** no `fetch` (`/api/usuarios`, `/api/tarefas` com GET/POST/PUT/DELETE, `/api/lento`, `/api/erro`).
- **Módulos prontos** (`modulos`): arquivos que o exercício oferece para importar, mostrados acima do editor.
- **Autocomplete, camada 2** (`src/editor/ts.ts`, `ts.worker.ts`): TypeScript 6.0.3 do jsDelivr num worker (só baixa ao abrir um
  editor de JavaScript/HTML; cache primeiro; fora do precache): métodos do DOM e dos objetos com assinatura e documentação,
  tipo ao passar o mouse e erros sublinhados em português. Funciona dentro dos `<script>` do HTML. Sem rede, fica a camada 1.
- **Validador**: JavaScript e verificações de DOM no Chrome/Edge instalado (`playwright-core`); no CI, o Chrome do runner. Valida
  todas as soluções e avisa se o código inicial já passa. Total: 480 exercícios, 777 soluções e 405 blocos, tudo certo.
- Testes novos (proteção dos laços, scripts do HTML, imports dos módulos, resultado e veredito do iframe, explicações dos erros de
  JS, schema da Web): 398 no total.
- **Decisões novas**: 44–49 no `CLAUDE.md` (iframe isolado, verificação em página nova, API simulada, módulos como URLs,
  LanguageService do TypeScript, validador da Web no Chrome/Edge).

### Fase 8 — Configurações do editor, autocomplete, notas da teoria e sons do player (2026-12-09)

- **Configurações → Editor** (`src/config.ts`, `src/pages/Configuracoes.tsx`), com prévia ao vivo em Python, C, C# e
  pseudocódigo: cores do código (Aero, que segue o tema do site; One Dark; GitHub Claro), fonte (Consolas do sistema, JetBrains
  Mono, Fira Code com ligaduras, Cascadia Code), tamanho (12–22 px), altura da linha, tab de 2 ou 4 espaços (o pseudocódigo
  fica em 3, como no VisuAlg) e quebra de linha. As cores e a fonte valem também nos blocos de código da teoria e das
  visualizações; o código dentro do texto continua com as cores do site. Os editores abertos mudam na hora (compartimento do
  CodeMirror + variáveis CSS).
- **Autocomplete, camada 1** (`src/editor/completar.ts`): palavras-chave, funções da biblioteca, trechos prontos em português
  (`for`, `while`, `if`/`else`, `switch`, `main`, `Main`, `metodo`, `prop`, `cw`, `printf`, `scanf`, `malloc`, `algoritmo`,
  `para`, `enquanto`…) e os nomes do próprio arquivo, fora de comentários e strings. Python usa o do `@codemirror/lang-python`
  (palavras-chave, funções prontas, trechos e nomes por escopo). As sugestões abrem no `body` (antes eram cortadas na última
  linha do editor).
- **Autocomplete, camada 2 (TypeScript num worker): não feita, proposta para a Fase 9.** O site ainda não tem editor nem
  runner de JavaScript/TypeScript; eles chegam com a trilha Web. Fazer agora seria baixar o TypeScript (alguns MB) para nada.
- **Teoria sem o vão à direita** (`src/teoria/PainelTopico.tsx`): coluna fixa (sticky dentro do `.conteudo`) com **Nesta
  página** (títulos h2/h3 da teoria e "Exercícios", acendendo conforme a leitura, clique leva à seção) e **Minhas notas** (texto
  livre por tópico, salvo meio segundo depois de parar de digitar). A decisão de mostrar a coluna é por container query no
  tópico (≥ 1060 px); abaixo disso, um botão "Nesta página e minhas notas" no fim da página.
- **Notas no Dexie** (tabela `notas`, versão 2 do banco), no **backup JSON** (versão 2; backups da versão 1 continuam
  importáveis; mesclar fica com a nota editada por último) e no **zip** (`notas/<trilha>/<tópico>.md`).
- **Sons no player** (`src/visualizacao/sonorizar.ts`, `tocarNota` em `src/sons/sons.ts`): ao "Tocar", cada passo soa uma nota
  da pentatônica de dó (C4–C6) cuja altura segue o valor destacado (no grafo, a letra do vértice); comparar = tom curto, trocar =
  sino, achar = sino agudo, visitar = tom de triângulo; até duas notas por passo (os dois comparados). No passo a passo do
  pseudocódigo, condição verdadeira soa aguda e falsa grave. Só com os sons ligados; botão "Som dos passos" (mudo do player,
  lembrado). "Reduzir movimento" não cala o som.
- **Bug da seleção de texto** (relatado pelo aluno): reproduzido **no editor**. A linha ativa tinha fundo opaco e fica por cima
  da camada de seleção do CodeMirror, então a linha do cursor "perdia" a seleção enquanto o aluno arrastava. Agora a linha ativa é
  translúcida. Também: a seleção de um editor sem foco ficava com a mesma cor forte (pareciam duas seleções na página ao
  selecionar outro texto); agora fica mais clara. No texto da teoria a seleção não falhou nos testes (arrastar, duplo e triplo
  clique, com o relógio da barra de tarefas e o liveQuery mudando o DOM): nenhum nó do texto é trocado durante a seleção.
- Corrigido: o backup recusava submissões de pseudocódigo (Lógica) ao importar (`ler-backup.ts` não listava a linguagem).
- Testes novos: autocomplete, notas no backup e no zip, notas por passo, escala das notas (375 no total). Pedaço principal:
  428 KB (137 KB com gzip), sem zod nem CodeMirror. Fontes de código: 3 × 21–29 KB no precache.

### Fase 7 — Tema Aero e redesign: "Linha de Código" (2026-12-09)

- **Propostas antes de aplicar** (`docs/redesign/`): direções A/B/Aero, quadros de referência, o mockup Aero completo, o meio-termo
  (`aero-meio-*.png`, `aero-noite.png`), a página para ouvir os sons e os prompts das imagens. O aluno escolheu o Aero no estilo
  Windows Vista/7 como tema principal, num meio-termo mais claro e acessível.
- **Nome novo: Linha de Código.** Cada trilha é uma linha de metrô e cada tópico uma estação (o logo é uma linha com duas estações).
- **Temas**: Aero (padrão), Aero Noite e Aero Básico (sem vidro), mais Automático. Tokens novos para o vidro, a moldura, os botões
  e as cores das linhas; realce de código com as cores do Visual Studio da época (claro e escuro).
- **Moldura** (`src/moldura/`): janela de vidro com título brilhante, caminho clicável e busca; lateral contextual (dentro de uma
  trilha mostra os tópicos com o progresso e os exercícios do tópico aberto); barra de tarefas com o orbe, uma linha por trilha
  enchendo de verde com o progresso, Visualizações e Laboratório e a bandeja (offline, sons, tema, relógio); doca no celular.
- **Tela inicial nova**: "Bem-vindo de volta" (ou "Por onde começar" na primeira visita, com quatro caminhos), Continuar de onde
  parei (com a estação), Revisar hoje e o **mapa de linhas** (estações completas cheias, balão "Você parou aqui"); no celular, a lista
  das linhas com barras de progresso. Em telas grandes, gadgets de calendário (sequência de dias) e medidor.
- **Página da trilha como linha**: estações descendo pelo trilho na cor da trilha.
- **Busca (Ctrl+K ou /)** de trilhas, tópicos, exercícios e problemas, sem acento e por palavras, com setas e Enter
  (`virtual:indice-conteudo`, gerado no build).
- **Configurações** (`#/configuracoes`): tema, papel de parede (7 fotos + "do tema" + "só o degradê") e sons (liga/desliga, volume,
  ouvir cada um). As configurações do editor ficam para a Fase 8.
- **Sons** (Web Audio, desligados por padrão): aceito, tópico concluído, erro, tempo esgotado, notificação, dica (dicas e "Revelar
  resposta"), clique ao navegar e abertura no primeiro toque do dia. **Balões** de aviso no canto, como os da bandeja do Windows 7.
- **Imagens**: 32 ícones (o livro da teoria chegou depois do merge) e 7 papéis de parede gerados pelo aluno a partir dos prompts, convertidos para WebP (ícones de 96 px;
  ~140 KB no total). Ícone do app em PNG (192/512) para o PWA e o iOS. Fonte Selawik (OFL) como reserva da Segoe UI.
- **Acessibilidade**: foco visível, "Pular para o conteúdo", contraste ≥ 4,5:1 nos textos, sigla sempre com o nome ao lado,
  `prefers-reduced-motion`, `prefers-reduced-transparency`, `forced-colors`, alvos de 40+ px no celular.
- Depois do merge: o papel de parede "Do tema" voltou a ser a **aurora desenhada** do mockup (SVG de 4–7 KB, nítida em
  qualquer tamanho); as fotos continuam como opção. O balão "Você parou aqui" abre para a direita perto da borda.
- Corrigido: chave repetida do React no gráfico da medição ("c·n log n" em duas séries).
- Testes novos: índice e busca, caminho da barra de endereço (359 no total). Pedaço principal: 425 KB (136 KB com gzip), sem zod
  nem CodeMirror.

### Fase 6 — AED parte 2 (2026-12-09)

- **Renderizadores novos**: **árvore** (`DesenhoArvore.tsx` + `layout.ts`: binária com filhos nulos guardando lugar,
  nós com várias chaves da árvore B, cores da rubro-negra com V/P também em texto, notas como `fb +1` ou `[3]`, ponteiros
  nomeados, contorno duplo para fim de palavra da trie) e **grafo** (dirigido com setas e arestas de ida e volta
  separadas, pesos com halo, notas nos vértices). Tabela com todos os destaques (células da PD).
- **"Desenhe seu próprio grafo"** (`EditorGrafo.tsx`): clique no fundo cria vértice, clique em dois vértices cria aresta
  (com o peso do campo), clique na aresta apaga, botão para apagar o vértice, ou o texto `A-B:4 C`. Funciona no toque.
- **31 visualizações novas** (65 no total): Fibonacci ingênuo e memoizado (pilha de chamadas + árvore de recursão),
  Hanói, permutações e N rainhas; dispersão com encadeamento e com sondagem linear/quadrática/dupla (rehash); percursos,
  árvore de busca (buscar/remover), AVL (rotações LL/LR/RR/RL), rubro-negra (casos do conserto), árvore B (t = 2), heap
  (mínimo/máximo), trie e union-find (rank e compressão); matriz × listas, BFS, DFS (tempos d/f), Kahn, componentes,
  Dijkstra, Bellman-Ford (ciclo negativo), Prim e Kruskal; dois ponteiros, janela deslizante, prefixos, seleção de
  atividades, troco (guloso × PD), mochila 0/1 e LCS com a tabela preenchida célula a célula.
- **Trilha de AED parte 2**: 15 tópicos novos (13 a 27: recursão, backtracking, dispersão, árvores binárias, de busca,
  balanceadas, heaps, trie/union-find, grafos e buscas, ordenação topológica e componentes, caminhos mínimos, árvore
  geradora mínima, técnicas em vetores, guloso e divisão e conquista, programação dinâmica), **91 exercícios**: 60 de
  implementação em **C, Python e C#** e 31 "qual o estado depois do passo X?" (com árvores em pré-ordem, tabelas de
  dispersão, vetores `dist`/`pai`/`dp`, variáveis). Cada tópico tem quiz, "preveja" e erros comuns na teoria.
- Exercícios de estado com **árvore** (pré-ordem; na rubro-negra `10P 5V`). O validador agora recusa respostas com valor
  vazio ou `∞` e opções da entrada que não existem (antes caíam em silêncio na primeira).
- Entradas de teste limitadas a 24 KB no gerador: com 10⁵ elementos a trilha passava de 70 MB no precache; agora a trilha
  de AED inteira tem ≈ 3 MB (decisão 32 do `CLAUDE.md`).
- Tokens `--no-preto*` (nó preto da rubro-negra legível nos dois temas).
- Testes: marcos únicos em todas as visualizações novas, Fibonacci (2·fib(n+1) − 1 e 2n − 1 chamadas), Hanói (regras e
  2ⁿ − 1), permutações em ordem, N rainhas válidas, dispersão, ordem da ABB e remoção, AVL balanceada a cada inserção,
  propriedades da rubro-negra e da árvore B, heap, trie, union-find contra união ingênua, layout sem sobreposição, BFS e
  Dijkstra contra Floyd, Bellman-Ford (exemplo e ciclo negativo), Prim = Kruskal, ordem topológica válida, troco e mochila
  contra força bruta, LCS. 352 testes.
- Validador: site todo com 413 exercícios, 710 soluções e 377 blocos em ≈ 200 s.
- Testado no navegador: Dijkstra com o grafo editado (vértice novo ligado com peso), rubro-negra no tema escuro, mochila,
  exercício de estado da rubro-negra aceito, teoria de grafos no celular (375 px) com o editor por toque.

### Fase 5 — Linguagem C e AED parte 1 (2026-12-09)

- **Visualização da memória** (`src/visualizacao/memoria.ts` + `DesenhoMemoria.tsx`): pilha de quadros (um por
  chamada), heap (blocos do `malloc`, liberados riscados) e dados globais/literais, cada variável com tipo, endereço e
  bytes; setas de ponteiros medidas no DOM, **pendurada** (tracejada, vermelha) depois do `free`. Onze programas em C
  (variáveis, laço, troca por valor × referência, vetor em função, ponteiros e aritmética, strings, malloc/realloc/free,
  structs e `->`, lista ligada, arquivos com o "disco" byte a byte, globais), um por tópico da trilha de C, com a saída
  do programa num painel. Saídas conferidas com compilador.
- **Renderizadores novos**: lista ligada (simples, dupla, circular, sentinela, ponteiros nomeados, nós soltos) e gráfico
  (linhas, barras, tracejada; escala log; legenda, rótulo no fim, dica com o mouse/toque; paleta `--serie-1..6` validada
  nos dois temas).
- **Visualizações novas** (34 no total, galeria agrupada): selection, insertion, shell, merge (com o auxiliar), quick (pivô
  último/meio/mediana de três, profundidade), heap, counting e radix sort; busca binária (qualquer/primeira ocorrência);
  vetor dinâmico (custo de cada inserção e média amortizada), lista simples, lista dupla circular com sentinela, Josephus
  na lista circular, parênteses, notação pós-fixa, fila circular e deque. **Corrida** de duas ordenações lado a lado.
- **Blocos de análise** na teoria: `:::complexidade` (funções de crescimento, escala log, "quanto tempo isso dá?"),
  `:::teorema-mestre` (passos e árvore de recursão desenhada), `:::medicao` (tempo e comparações medidos no navegador
  com a curva teórica ajustada) e `:::corrida`.
- **Exercício "qual o estado depois do passo X?"** (`correcao: "estado"`): a resposta sai dos **marcos** do gerador
  (`passada 2`, `partição 1`, `operação 3`…); aceita espaços, vírgulas e setas; errar só marca a pergunta; depois,
  "Ver a visualização com esta entrada".
- **Trilha de C** (`content/linguagens/c/`, "C" no menu): 10 tópicos (tipos/printf/scanf, condicionais e laços, funções e
  passagem por referência, vetores e matrizes, strings, ponteiros, alocação dinâmica, structs, arquivos, modularização),
  **51 exercícios** e teoria com visualização de memória em todos os tópicos.
- **Trilha de AED parte 1** (`content/aed/`, "AED" no menu): 12 tópicos (análise, notação assintótica, recorrências,
  invariantes, TAD e vetor dinâmico/amortizada, listas, pilhas, filas e deques, busca, ordenação elementar, eficiente e
  linear com o limite Ω(n log n)), **63 exercícios**: 47 de implementação em **C, Python e C#** e 16 de estado; quizzes
  "qual a complexidade deste código?" na teoria.
- Validador: confere os blocos novos (ids de funções, algoritmos e corredores; parâmetros do Teorema Mestre) e os
  exercícios de estado (visualização, entrada válida, cada marco acontece). Site todo: 322 exercícios, 499 soluções e
  326 blocos em ≈ 130 s.
- Corrigido: o harness do Python volta o limite de recursão a 1000 a cada execução (um `setrecursionlimit` alto de uma
  execução derrubava o Pyodide na próxima recursão infinita). "1 exercício resolvido" no singular na tela inicial.
- Testes: máquina de memória (endereços, setas, free, saídas de todos os programas), todas as ordenações (três pivôs do
  quick), estruturas lineares (Josephus pela fórmula, pós-fixa, fila/deque), marcos únicos, exercícios de estado, Teorema
  Mestre e medição, parser dos blocos novos. 229 testes.
- Testado no navegador: gráfico de complexidade (linear e log), Teorema Mestre com a árvore, medição, corrida,
  exercício de estado com envio errado e aceito, memória com seta pendurada no celular (375 px, tema claro), menu e tela
  inicial com as trilhas novas.

### Fase 4 — Motor de visualização e trilha de Lógica de Programação (2026-12-08)

- **Pseudocódigo** (estilo VisuAlg) com **interpretador próprio** (`src/pseudo/`): tipos inteiro/real/caractere/lógico,
  `se`/`escolha`/`enquanto`/`para` (com `passo`)/`repita`/`interrompa`, funções e procedimentos com variáveis locais e
  recursão, funções prontas, `escreva`/`escreval` com `x:w:d`, `leia` por tokens. Erros de sintaxe e de tipo antes de
  rodar, com linha/coluna e dicas (`=` como atribuição, `==`, `!=`, comparação encadeada, `fimse` faltando com a linha
  do `se` aberto, variável não declarada). Virou a 5ª linguagem dos runners (worker próprio), do editor (realce e
  indentação de 3 espaços), do laboratório e do validador. Sem download: vem com o site.
- **Motor de visualização** (`src/visualizacao/`): algoritmos como geradores de passos; player com tocar/pausar,
  avançar/voltar, reiniciar, velocidade (0,5× a 4×), barra de posição e teclado (← → Home End); código em
  pseudocódigo, C, Python e C# com a linha atual marcada (a linguagem escolhida fica lembrada); variáveis (as que
  mudaram ficam marcadas); contadores; explicação de cada passo (`aria-live`). Entrada digitada ou gerada (aleatória,
  ordenada, invertida, quase ordenada). Renderizadores: **vetor** (barras/caixas, ponteiros), **pilha**, **fila** e
  **tabela**. Seis visualizações: maior elemento, busca linear, tabuada (laços aninhados), inverter texto com pilha,
  fila de atendimento e bubble sort. Galeria em `#/visualizacoes` (cartão na tela inicial).
- **Passo a passo de programas em pseudocódigo** (bloco `:::passo-a-passo`): linha atual, uma caixa de variáveis por
  chamada de função (a pilha de chamadas), saída acumulada e explicação de cada evento.
- **Fluxograma interativo** gerado do código (`:::fluxograma`): formas padrão (terminal, entrada, processo, decisão,
  saída, chamada), desvios lado a lado, laços com a seta de volta; o nó do passo atual acende. Modo **"Eu sigo o
  fluxo"**: antes de cada decisão o aluno diz se a condição é V ou F; errar mostra "Ainda não" e não avança.
- **Teste de mesa** (`:::teste-de-mesa` e exercícios `correcao: "teste-de-mesa"`): a tabela sai da execução (uma linha
  por atribuição/leitura, condição V/F e saída), o aluno preenche e a correção marca as células erradas sem revelar o
  valor; depois, "Ver o passo a passo".
- **Tabela-verdade** (`:::tabela-verdade` e exercícios `correcao: "tabela-verdade"`): colunas por subexpressão, até
  5 variáveis; modos preencher, `mostrar` e `livre` (o aluno digita qualquer expressão e vê a tabela e se é
  tautologia/contradição/contingência).
- **Trilha de Lógica** (`content/logica/`, link "Lógica" no menu do desktop e na tela inicial): os 12 tópicos (algoritmos e
  pseudocódigo, fluxogramas, variáveis e tipos, operadores, condicionais, laços, teste de mesa, modularização,
  proposições e conectivos, tabelas-verdade, equivalências e De Morgan, lógica nas condicionais), **55 exercícios**
  (código em pseudocódigo **ou** Python, testes de mesa e tabelas-verdade; ≥ 4 por tópico, 2+ dificuldades) e
  45 blocos verificados na teoria (inclusive todos os blocos novos). Validador do site todo: 208 exercícios,
  291 soluções e 229 blocos em ≈ 104 s.
- Exercícios especiais gravam submissões normais (linguagem `pseudocodigo`, tabela como texto): progresso,
  estatísticas, histórico, "Revisar hoje" e backup funcionam sem mudança; rascunho da tabela salvo sozinho.
- Fonte de código sem ligaduras (`>=` não vira `≥`) em todo o site.
- Testes Vitest novos: interpretador (aritmética, formatação, `leia`, controle, funções/recursão, erros, rastro),
  geradores das visualizações (estado final certo: máximo, posição, vetor ordenado com trocas = inversões, texto
  invertido, ordem da fila, tabuada; rótulos existentes nas 4 linguagens), fluxograma (todo evento acende um nó, sem
  sobreposição), teste de mesa, tabela-verdade e os blocos novos do parser. 156 testes.
- Testado no navegador (desktop e 375 px, claro e escuro): player do bubble sort com troca de linguagem, fluxograma com
  "Eu sigo o fluxo" (erro e acerto), teste de mesa na teoria, exercício de tabela-verdade com envio errado e aceito,
  histórico com a tabela, rascunho restaurado, runner de pseudocódigo (saída, laço infinito, erro com linha).

### Fase 3 — Problemas gerais, estatísticas, exportar/importar (2026-12-08)

- **18 problemas gerais** (`content/problemas/problemas.json`, rota `#/problemas`): entrada e saída padrão,
  resolvidos em **Python, C#, C ou C++** à escolha, com solução de referência nas quatro, casos ocultos (alguns
  grandes, para pegar solução lenta) e dicas. Tags: strings, matemática, simulação, ordenação, recursão, grafos e
  programação dinâmica (lista fechada em `TAGS`, `src/conteudo/schema.ts`). Lista com filtros por tag, dificuldade e
  situação (guardados na URL) e barra de progresso. O validador exige ≥ 15 problemas, ids únicos, tag e as quatro linguagens.
- **Seletor de linguagem** no exercício (aparece quando o exercício aceita mais de uma): cada linguagem tem o seu
  rascunho e código inicial; a última escolhida vira a preferida. A tela do exercício virou um componente comum
  (`src/exercicio/TelaExercicio.tsx`) usado pelas trilhas e pelos problemas.
- **Painel de estatísticas** (`#/estatisticas`), tudo calculado no navegador a partir dos envios (`src/dados/estatisticas.ts`,
  funções puras com testes): resumo (resolvidos, taxa de acerto, envios até acertar, sequência, tempo), calendário de
  atividade estilo GitHub (53 semanas, descrição do dia ao passar o mouse/tocar), sequência atual e maior, tópicos mais
  fracos (≥ 3 envios), taxa de acerto por trilha, linguagem e tópico, distribuição dos tipos de erro e histórico de
  cada exercício com busca.
- **Histórico por exercício** (`#/historico/:id`, também pelo botão "Histórico (n)" no exercício): todas as tentativas,
  da mais recente, com veredito, linguagem, casos, tempos e o código de cada uma.
- **"Revisar hoje" com repetição espaçada** (caixas de Leitner: 1, 3, 7, 16, 35 e 75 dias). Primeiro os exercícios
  tentados e não resolvidos; depois os resolvidos cuja revisão venceu. Acertar de primeira sem dica pula caixas; ver a
  solução ou precisar de muitos envios recomeça do início. Aparece na tela inicial (5 primeiros) e no painel.
- **Seus dados**: exportar tudo em JSON; importar **mesclando** (junta os envios dos dois aparelhos sem repetir) ou
  **substituindo** (com confirmação); arquivo inválido dá mensagem clara. **Soluções aceitas em .zip**
  (`solucoes/<trilha>/<tópico>/<id>.<ext>`, com um comentário de cabeçalho), gerado por um escritor de zip próprio
  (`src/dados/zip.ts`, sem dependência).
- **C/C++ mais rápido na correção**: o worker guarda o último módulo compilado; um envio com 6 casos em C++ caiu de
  ≈ 5 s por caso para ≈ 4 s no total. O núcleo de compilação/execução saiu para `src/runners/clang-nucleo.ts`
  (sem DOM), usado também pelo validador.
- **Validador com C e C++**: o pacote npm `@yowasp/clang` (mesma versão da URL do jsDelivr; um teste confere) compila
  no Node. As 72 soluções dos problemas (18 × 4 linguagens) passam.
  Tudo (Python, C#, C e C++): 207 soluções e 184 blocos da teoria em ≈ 100 s.
- Menu: Início, Python, C#, Problemas e Estatísticas (📊 no celular). A página dos runners continua pela tela inicial.
- Testes Vitest novos: estatísticas (agrupamentos, erros, sequências, calendário, tópicos fracos, repetição espaçada,
  resumo), backup (zip conferido byte a byte, leitura, mesclagem, soluções) e problemas no schema. 111 testes.
- Testado no navegador (desktop, 375 px, tema claro e escuro): filtros, troca de linguagem com rascunho por linguagem,
  envio errado em C e aceito em Python e C++, painel e calendário, histórico com o código, importação mesclando e
  substituindo, arquivo inválido, conteúdo do .zip, "Revisar hoje" no início e exercício de trilha (sem regressão).

### Fase 2 — Runner de C# pronto e trilha de C# (2026-12-08)

- **Trilha de C#** (`content/linguagens/csharp/`): os 14 tópicos pedidos (variáveis e tipos → LINQ básico),
  70 exercícios (5 por tópico, de fácil a difícil, com solução de referência e casos ocultos) e 118 blocos
  executáveis/verificáveis na teoria, com caixas `comparacao` com Python e C onde ajudam (tipos, `ref`/`out`,
  `string` × vetor de `char`, exceções × códigos de erro, LINQ × compreensões de lista…). Link "C#" no menu e na tela inicial.
- **Runner de C#**:
  - **Mensagens do compilador em português** (as DLLs satélite pt-BR do Roslyn vão embutidas como recurso e são
    entregues pelo `AssemblyLoadContext.Default.Resolving`), ex.: `erro CS0103: O nome "y" não existe no contexto atual`.
  - **Exceções com número de linha**: o código do aluno é compilado com PDB portátil (árvore com caminho vazio
    evita o `Task.Run` do Roslyn) e o *IL offset* de cada quadro da pilha vira linha pelos *sequence points*.
    A pilha mostra só os métodos do aluno, com nomes legíveis (`Main (programa principal)`, `Cubo(…) (função local)`).
    A linha da exceção é sublinhada no editor.
  - **Explicação em português** das exceções comuns (índice fora, `null`, divisão por zero, overflow, cast,
    `Format`, `KeyNotFound`, pilha estourada, `NotImplemented`…); a mensagem original do .NET continua (em inglês).
  - **Pilha estourada** (fatal no .NET WASM): o worker avisa `reiniciar` e o host recria o runtime; o aluno vê
    `StackOverflowException` explicada e a próxima execução funciona.
  - **Trimming** (`TrimMode=partial` + `TrimmerRootAssembly` do que o aluno pode usar): 24,0 MB / 60 arquivos
    (≈ 9,1 MB com gzip), antes 34,4 MB / 179 arquivos (≈ 13,1 MB).
  - Erros do compilador sublinhados no editor pelos `diagnostics` do Roslyn (só os do código do aluno).
- **Realce de C#, C e C++** no editor e no código estático (modo `clike` do `@codemirror/legacy-modes`, com
  palavras-chave e tipos do C# moderno); as caixas de comparação agora têm cores.
- **Validador também para C#**: `npm run validar-conteudo` roda o **mesmo runtime WebAssembly do site** num
  `worker_thread` do Node (o `dotnet.js` roda sem mudanças no Node), com timeout de verdade e recriação depois de
  timeout/pilha estourada. Escolhido no lugar do SDK `dotnet` por fidelidade: mesmas mensagens, mesmos limites, mesmo
  comportamento de `Console`/cultura, e o CI já tem o build do runtime. Python + C#: 135 soluções e 184 blocos em ≈ 27 s.
  Pegou na escrita: sobrecarga de funções locais (proibida em *top-level statements*), saídas calculadas à mão
  erradas e arredondamento de casas `.5` (o .NET arredonda para o par: os testes evitam esses valores).
- Testes Vitest novos: núcleo do runner de C# (diagnósticos e linha da exceção) e realce de C#/C.
- Testado no navegador (desktop e 375 px): teoria rodando, `preveja` errado (só "Ainda não") e certo, exercício
  com exceção sublinhada, erro de compilação sublinhado, envio errado, dica, liberação da solução após 3 envios,
  envio aceito, progresso salvo na trilha, recuperação depois de pilha estourada. Cabeçalho ajustado para caber
  no celular com o link novo.

### Fase 1 — Trilhas, teoria interativa e exercícios de Python (2026-12-08)

- **Formato do conteúdo** (`content/`, documentado no README com exemplo completo): `trilha.json` e, por
  tópico, `teoria.md` (Markdown estendido) e `exercicios.json`. Schema zod em `src/conteudo/schema.ts`;
  regras entre arquivos (pastas listadas, ≥ 4 exercícios e ≥ 2 dificuldades por tópico, ids únicos) em
  `estrutura.ts`.
- **Blocos da teoria**: `executar` (editável, com entrada; `executar erro` para mostrar erros), `preveja`,
  `quiz` (uma ou várias corretas, com explicação), `lacuna` (`[[resposta|alternativa]]`), `erro-comum`,
  `comparacao` e `nota`. Errar um `preveja`/`quiz`/`lacuna` só avisa "Ainda não" (sem dizer o que está
  errado); a resposta aparece ao acertar ou com "Revelar resposta", liberado depois da primeira tentativa.
- **Exercícios**: casos visíveis e ocultos; "Rodar testes" (visíveis) e "Enviar" (todos, conta tentativa);
  comparação tolerante (espaços no fim, `\r\n`, quebras finais) mostrando a primeira linha diferente, com
  dicas ("só espaços", "maiúsculas", "separador decimal"); dicas progressivas; solução liberada ao acertar
  ou após N envios, registrando se viu antes de acertar; "rodar com outra entrada"; rascunho salvo sozinho.
- **Editor CodeMirror 6** (básico): realce de Python, erros sublinhados pelos `diagnostics` dos runners,
  Ctrl+Enter roda e Ctrl+Shift+Enter envia (também com o foco fora do editor).
- **Dexie**: submissões (código, tempos, tentativa, dicas, solução), progresso, rascunhos, teoria vista e
  último lugar. Tela inicial com "Continuar de onde parei" e um "Revisar hoje" simples (tentados e não resolvidos).
- **Navegação**: Início → trilha (que lista todos os exercícios) → exercício = 2 cliques. Desktop: enunciado
  e editor lado a lado; celular: abas Enunciado/Código.
- **Conteúdo de Python**: os 13 tópicos da especificação, 65 exercícios (5 por tópico, de fácil a difícil)
  e 66 blocos executáveis/verificáveis na teoria.
- **Validador** `npm run validar-conteudo` (≈ 3 s), no CI: todas as soluções passam em todos os casos;
  saídas de `preveja`/`lacuna` conferidas; `executar` sem erro (ou com erro, se marcado); avisa se o código
  inicial já passa. Pegou 4 saídas esperadas erradas enquanto o conteúdo era escrito.
- Testes Vitest: comparador, correção, schema (inclusive todo o `content/` real), parser da teoria e progresso.
- Testado no navegador (dev e build de produção): teoria (rodar, erro sublinhado, quiz, lacuna), exercício
  no desktop e no celular (375 px), envio errado e aceito, dicas, liberação da solução após 3 envios,
  rascunho restaurado, gravação no IndexedDB, tema claro e escuro.
- Decisões técnicas registradas no `CLAUDE.md` (itens 7 a 13).

### Fase 0 — Setup, deploy e protótipos dos runners (2026-12-08)

- Vite 8 + React 19 + TypeScript estrito + HashRouter, `base` `/treino-programacao/`.
- PWA com `vite-plugin-pwa`: app em precache; Pyodide/clang (jsDelivr) e runtime do C# com cache primeiro.
  **Testado offline**: com o servidor desligado, a página abre e Python, C e C# rodam.
- Temas claro/escuro/sistema por design tokens (`src/styles/tokens.css`); tela inicial com as trilhas planejadas.
- GitHub Actions: typecheck, testes, build do runtime .NET, build do site e deploy no Pages.
- `docs/ESPECIFICACAO.md`, `CLAUDE.md`, `PROGRESSO.md`, `README.md`.
- Página **Laboratório dos runners** (`#/laboratorio`) com exemplos de cada tipo de erro e botão "Medir tudo".
- Testes Vitest do leitor de mensagens do clang e da tradução de traps.

#### Relatório dos runners

Medido no navegador do app (Chromium, rede rápida, primeira visita sem cache, máquina desktop).
"Download" = o que trafega comprimido; "carga" inclui baixar, instanciar e aquecer o compilador.

| Runner | Funcionou? | Download (comprimido) | Descomprimido | Carga (1ª visita) | 1ª execução | Execuções seguintes |
|---|---|---|---|---|---|---|
| Python (Pyodide 314.0.8) | Sim | ≈ 5,7 MB (brotli, jsDelivr) | 12,9 MB | 2,4–3,0 s | 2–6 ms | 1–2 ms |
| C (clang 22 / YoWASP) | Sim | ≈ 20,2 MB (brotli, jsDelivr) | 99,6 MB | ≈ 2,1 s | 0,5–0,85 s (compilação) | 0,1–0,16 s |
| C++ (mesmo clang) | Sim, sem exceções | (mesmo do C) | (mesmo do C) | (mesmo do C) | ≈ 6 s com `<iostream>`, `<vector>`, `<map>`… | ≈ 5 s |
| C# (.NET 10 + Roslyn 5.12) | Sim | ≈ 9,1 MB (gzip, 60 arquivos; era 13,1 MB antes do trimming da Fase 2) | 24,0 MB | ≈ 2,4 s (≈1 s runtime + 1,3 s aquecendo o Roslyn) | 0,43 s | 15–85 ms (compilação 15–70 ms) |

Recuperação depois de um timeout (encerra e recria o worker, runtime vem do cache): Python ≈ 2,2 s, C# ≈ 1,7 s.
Estimativa para uma conexão de ≈ 10 Mbit/s (só pelo tamanho do download): ≈ 6 s (Python), ≈ 17 s (C/C++) e ≈ 8 s (C#).
Para medir a sua conexão: abra o site publicado numa janela anônima → Runners → "Medir tudo".

O que cada runner já trata:
- **Python**: stdin por string, stdout/stderr, `SyntaxError` como `compile_error` com linha/coluna, traceback só
  com as linhas de `main.py` (com o código), `sys.exit(n)`, timeout com saída parcial.
- **C/C++**: erros do clang com linha/coluna, ponteiros, `malloc/free`, structs, `stdio`, arquivos (em memória),
  STL; ponteiro nulo / índice fora / overflow / divisão por zero / recursão infinita viram `runtime_error`
  explicado em português com o nome da função; código de saída ≠ 0 vira `runtime_error`.
- **C#**: programas com `Main` ou *top-level statements*, `global using` padrão (System, Linq, Collections.Generic…),
  erros com linha/coluna e código CSxxxx (em português), exceções com mensagem real, linha e métodos da pilha,
  explicação em português, saída parcial no timeout, recuperação depois de pilha estourada (Fase 2).

## Pendências e problemas conhecidos

- **GitHub Pages precisa ser habilitado uma vez**: Settings → Pages → Source: *GitHub Actions*.
- **C#: às vezes a exceção sai sem linha.** Quando ela acontece na última instrução de um método (logo antes do
  `ret`), o interpretador do Mono WASM omite esse quadro da pilha. A explicação e a mensagem aparecem mesmo assim.
- **C#: mensagens das exceções em inglês** (só as do compilador têm tradução no Roslyn; o runtime não tem
  satélites pt-BR). Compensado pela linha "→ explicação" em português.
- **C# depende do build netstandard2.0 do Roslyn** por causa do bug do Mono WASM 10.0.11 com
  `Volatile.ReadBarrier`. Rever ao atualizar o SDK.
- **C++ lento para compilar** (≈ 4–6 s com STL; agora uma vez por envio, não por caso). Ideia: cabeçalho
  pré-compilado (PCH) dos cabeçalhos comuns, gerado no carregamento do runner.
- **C++ sem exceções** (`try/throw` dão erro de compilação).
- **C: erro de memória sem linha.** Ideia: compilar com `-g` e mapear o offset do trap para a linha via DWARF.
- O tamanho comprimido não é medido pela página (atrás do service worker o navegador só vê o corpo
  descomprimido); os números acima foram medidos direto no CDN e com gzip dos arquivos do .NET.
- **Tema Aero, o que ficou de fora**: a barra de comandos e o painel de detalhes do mockup na tela do exercício (ela reaproveita a
  tela antiga, com botões do Vista);
  os papéis de parede vieram com 1344 px de largura (bons até ~1920 px, um pouco suaves em telas maiores).
- As páginas antigas (estatísticas, visualizações, laboratório, problemas) mudaram só pelos tokens; não foram redesenhadas.
- Editor: o realce de C/C#/C++ é do modo `clike` (por expressões, sem árvore sintática): bom para cores e para o
  autocomplete da camada 1, mas sem dobra de código nem indentação esperta. Autocomplete semântico de Python e C# é da Fase 19.
- **Web**: o balão "Você parou aqui" do mapa cobre o rótulo da linha C quando o aluno está nas primeiras estações da Web (o balão
  sempre abre para cima). Problemas gerais ainda não aceitam JavaScript (opcional; precisaria de soluções em JS nos 18 problemas).
  Sem Prettier/formatação automática. Num exercício de evento, enviar um formulário sem `preventDefault` às vezes aparece como
  "a lista ficou vazia" em vez de "a página recarregou" (a navegação do iframe chega depois da verificação).
- O validador da Web precisa de um Chrome ou Edge instalado (`CHROME_CANAL=chrome|msedge`).
- As fontes de código têm só o subconjunto latino (acentos do português incluídos); símbolos fora dele (ex.: `←`) usam a
  fonte seguinte da lista.
- **Renderizadores que faltam no motor**: formas de onda (os circuitos sequenciais usam uma tabela "linha do tempo").
- **Fase 12, o que ficou de fora**: o rvasm não aceita `lw rd, rótulo` (use `la` + `lw 0(reg)`) e os rótulos usados antes de
  definidos em `la`/`li` precisam estar abaixo de 0x800; sem extensões F/A/C nem CSRs; a placa do simulador não tem os segmentos
  de verdade (o display mostra o dígito hexa, como no processador dos labs); no exercício de expressão, o mapa de rascunho tem a
  caixa "mostrar o mínimo" (desligada), que revela a resposta; o editor de circuitos não tem portas com mais de 2 entradas nem
  blocos (mux, somador) prontos.
- **Fase 13, o que ficou de fora**: o processador da placa lê a memória de forma assíncrona (funciona no simulador, não cabe numa
  FPGA; para a placa de verdade, use o multiciclo do lab 10) e não tem a extensão M nem console; o validador de Verilog precisa de
  internet (carrega o simulador publicado); no simulador, uma memória com o endereço vindo direto de um registrador lê 0 no ciclo 0
  (o Yosys junta o registrador à porta de leitura), então os vetores desses exercícios começam com 1 ciclo; a teoria de
  modularização em C ainda tem os 4 primeiros exercícios com os arquivos simulados por comentários; o bloco `executar` da teoria
  não tem abas de arquivos (só `:::placa` tem).
- **Layout da árvore**: um pai com muitas chaves (árvore B) pode encostar na subárvore à esquerda; no grafo, a nota de um
  vértice às vezes encosta no peso de uma aresta próxima. Só estética; as posições do grafo vêm de um círculo quando o
  vértice é novo no texto (arraste não existe — apague e recrie para mudar de lugar).
- **Testes pequenos não pegam solução lenta**: as entradas têm até alguns milhares de elementos (decisão 32), então um
  O(n²) passa onde o enunciado diz 10⁵. Ideia: gerar entradas grandes no navegador a partir de uma semente.
- Visualizações de grafos: vértices A–J, até 20 arestas, origem sempre A.
- **Memória de C é simulada**: os programas são fixos (sem entrada do aluno, exceto o laço). Visualizar a memória do
  código que o aluno escreve exigiria instrumentar o clang; fica como ideia.
- A medição empírica roda na página (em fatias): com "n até" no máximo, o insertion sort leva alguns segundos.
- Os geradores de conteúdo de C e AED (scripts Python que rodam as soluções para obter as saídas) não estão no
  repositório; o validador confere tudo de novo, então editar o JSON à mão é seguro. O pseudocódigo ainda não tem vetores
  (`vetor[1..n] de inteiro`): entram quando a trilha de AED precisar.
- **Fluxograma só do programa principal** (funções aparecem como um nó de chamada) e, em programas grandes, o desenho
  fica comprido: a caixa rola. No celular ele não encolhe abaixo de 75% (rola de lado).
- O teste de mesa acompanha só o programa principal (o que acontece dentro das funções não vira linha).
- O validador não tem timeout real para Python nem C/C++ no Node (só o `timeout-minutes` do passo no CI).
- Dados só no navegador: limpar os dados do site apaga o progresso. Exporte de vez em quando (Estatísticas → Seus dados).
- O validador de C# precisa do runtime gerado (`npm run build:csharp`, que exige o SDK .NET 10 e o workload `wasm-tools`).
- **Git simulado, o que ficou de fora**: rebase, cherry-pick, bisect, blame, reflog e `git clean` (o terminal avisa que não tem);
  o `git commit` sem `-m` não abre editor (pede a mensagem); `stash` só com arquivos rastreados (sem `-u`); `revert` de commit de
  merge não é aceito; o diff não detecta renomeação; o `.gitignore` aceita os padrões comuns (os do isomorphic-git). O terminal
  recomeça do zero a cada visita (o estado não é salvo, só os comandos do exercício).
- O pedaço do editor tem ≈ 610 kB (o build avisa); dá para enxugar carregando só as linguagens usadas.
- **Fase 11, o que ficou de fora**: o **projeto integrador opcional** (front + API simulada + SQL ao longo de vários exercícios); o
  Express simulado não tem `express.static`, `Router`, cookies nem `res.redirect`, e o back-end simulado não fala com o SQLite (os
  dados ficam em variáveis, como nos guias antes do "E o banco?"). Teoria de SQL sem `preveja` (a saída em caixas é ruim de
  digitar): usa quizzes. Sem transações (`BEGIN`/`COMMIT`) nem `JOIN` além de INNER/LEFT na teoria.
- **Fase 15, o que ficou de fora**: corrente alternada senoidal, amplificadores e transistor PNP/MOSFET; diodo com a curva
  exponencial (o modelo é de queda constante); fios só ligam pelas pontas (um fio que cruza outro não liga); a correção `medidas`
  mede um estado só (não há "com a chave aberta, X; fechada, Y" no mesmo exercício); protoboard só para consulta (montar nela fica
  para o Arduino).
- **Fase 14, o que ficou de fora**: memória virtual e TLB, E/S por interrupção e DMA (só os conceitos estavam previstos; ficam para
  uma revisão da trilha); a cache vê só os acessos a dados (sem cache de instruções); `mul`/`div` passam pela ULA em 1 ciclo no
  pipeline; o desvio é sempre resolvido no fim do EX (2 ciclos de penalidade), sem a variante que resolve no ID; o diagrama mostra no
  máximo 120 instruções.
