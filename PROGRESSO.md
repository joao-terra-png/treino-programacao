# Progresso

> Leia também `CLAUDE.md` (arquitetura e decisões) e `docs/ESPECIFICACAO.md` (pedido original).

## Fase atual

**Fase 2 concluída** (PR aberto em 2026-12-08). **Próxima: Fase 3** (ver `docs/ESPECIFICACAO.md`).

## Fases concluídas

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
- **C++ lento para compilar** (≈ 5–6 s com STL). Ideia: cabeçalho pré-compilado (PCH) dos cabeçalhos comuns,
  gerado no carregamento do runner.
- **C++ sem exceções** (`try/throw` dão erro de compilação).
- **C: erro de memória sem linha.** Ideia: compilar com `-g` e mapear o offset do trap para a linha via DWARF.
- O tamanho comprimido não é medido pela página (atrás do service worker o navegador só vê o corpo
  descomprimido); os números acima foram medidos direto no CDN e com gzip dos arquivos do .NET.
- Ícone do PWA só em SVG (falta PNG para iOS).
- Editor: CodeMirror básico. Temas, fontes, configurações e autocomplete na Fase 8. O realce de C/C#/C++ é do
  modo `clike` (por expressões, sem árvore sintática): bom para cores, mas sem dobra de código nem indentação esperta.
- **Visualização embutida** na teoria (bloco previsto na especificação) fica para a Fase 4, com o motor de visualização.
- "Revisar hoje" ainda é só "tentados e não resolvidos"; a repetição espaçada vem com as estatísticas (Fase 3).
- O schema aceita exercícios com várias linguagens, mas a página usa só a primeira; o seletor entra quando
  houver exercícios multilinguagem (Problemas gerais, Fase 3).
- O validador roda Python e C#; C/C++ entram junto com o conteúdo delas (provavelmente o clang do YoWASP no Node).
- O validador de C# precisa do runtime gerado (`npm run build:csharp`, que exige o SDK .NET 10 e o workload `wasm-tools`).
- O pedaço do editor tem ≈ 560 kB (186 kB gzip); dá para enxugar carregando só as linguagens usadas.
