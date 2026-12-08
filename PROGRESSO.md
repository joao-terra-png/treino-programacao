# Progresso

> Leia também `CLAUDE.md` (arquitetura e decisões) e `docs/ESPECIFICACAO.md` (pedido original).

## Fase atual

**Fase 1 concluída** (PR aberto em 2026-12-08). **Próxima: Fase 2** — runner de C# e conteúdo de C#.

## Fases concluídas

### Fase 1 — Trilhas, teoria interativa e exercícios de Python (2026-12-08)

- **Formato do conteúdo** (`content/`, documentado no README com exemplo completo): `trilha.json` e, por
  tópico, `teoria.md` (Markdown estendido) e `exercicios.json`. Schema zod em `src/conteudo/schema.ts`;
  regras entre arquivos (pastas listadas, ≥ 4 exercícios e ≥ 2 dificuldades por tópico, ids únicos) em
  `estrutura.ts`.
- **Blocos da teoria**: `executar` (editável, com entrada; `executar erro` para mostrar erros), `preveja`,
  `quiz` (uma ou várias corretas, com explicação), `lacuna` (`[[resposta|alternativa]]`), `erro-comum`,
  `comparacao` e `nota`.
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
- **Decisões técnicas** (ainda não copiadas para o `CLAUDE.md`, cuja edição foi bloqueada nesta sessão):
  - o validador no Node importa `src/conteudo/*.ts` direto (remoção de tipos nativa), por isso os imports
    *entre* esses arquivos levam `.ts` (`allowImportingTsExtensions`); Python roda no pacote npm
    `pyodide@314.0.8` com o mesmo harness do worker (`src/runners/python-harness.ts`);
  - `corrigir` recebe a função de execução (navegador: runners; validador: Pyodide do Node) e para no
    primeiro erro de compilação ou tempo esgotado;
  - `WorkerHost.run` enfileira as execuções (vários blocos da teoria podem pedir ao mesmo tempo);
  - `marked` sem sanitizar (o conteúdo é nosso e passa por PR); cores do código pelas classes `tok-*`
    do `classHighlighter`, iguais no editor e no código estático;
  - a tela inicial usa só `src/conteudo/indice.ts` (sem zod) para manter o pedaço principal leve;
  - booleanos não viram índice no IndexedDB: o progresso filtra em memória.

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
| C# (.NET 10 + Roslyn 5.12) | Sim | ≈ 13,1 MB (gzip, 179 arquivos) | 34,4 MB | ≈ 2,4 s (≈1 s runtime + 1,3 s aquecendo o Roslyn) | 0,43 s | 15–85 ms (compilação 15–70 ms) |

Recuperação depois de um timeout (encerra e recria o worker, runtime vem do cache): Python ≈ 2,2 s, C# ≈ 1,7 s.
Estimativa para uma conexão de ≈ 10 Mbit/s (só pelo tamanho do download): ≈ 6 s (Python), ≈ 17 s (C/C++) e ≈ 12 s (C#).
Para medir a sua conexão: abra o site publicado numa janela anônima → Runners → "Medir tudo".

O que cada runner já trata:
- **Python**: stdin por string, stdout/stderr, `SyntaxError` como `compile_error` com linha/coluna, traceback só
  com as linhas de `main.py` (com o código), `sys.exit(n)`, timeout com saída parcial.
- **C/C++**: erros do clang com linha/coluna, ponteiros, `malloc/free`, structs, `stdio`, arquivos (em memória),
  STL; ponteiro nulo / índice fora / overflow / divisão por zero / recursão infinita viram `runtime_error`
  explicado em português com o nome da função; código de saída ≠ 0 vira `runtime_error`.
- **C#**: programas com `Main` ou *top-level statements*, `global using` padrão (System, Linq, Collections.Generic…),
  erros com linha/coluna e código CSxxxx, exceções com mensagem real e métodos da pilha, saída parcial no timeout.

## Pendências e problemas conhecidos

- **GitHub Pages precisa ser habilitado uma vez**: Settings → Pages → Source: *GitHub Actions*.
- **C#: mensagens do compilador em inglês.** Os recursos pt-BR do Roslyn não chegam ao `dotnet publish`
  quando o Roslyn é referenciado por `<Reference>` (necessário pelo bug do `ReadBarrier`). Tentar na Fase 2.
- **C#: exceções sem número de linha** (sem PDB, ver CLAUDE.md). Ideia para a Fase 2: mapear o *IL offset*
  do quadro da pilha para a linha usando os *sequence points* calculados por nós, ou gerar o PDB num caminho
  sem `Task.Run`.
- **C#: runtime de 13 MB.** Dá para cortar assemblies que o aluno não usa (Xml, Data, Net…) com trimming
  e `TrimmerRootAssembly` para os que o código do aluno pode usar.
- **C# depende do build netstandard2.0 do Roslyn** por causa do bug do Mono WASM 10.0.11 com
  `Volatile.ReadBarrier`. Rever ao atualizar o SDK.
- **C++ lento para compilar** (≈ 5–6 s com STL). Ideia: cabeçalho pré-compilado (PCH) dos cabeçalhos comuns,
  gerado no carregamento do runner.
- **C++ sem exceções** (`try/throw` dão erro de compilação).
- **C: erro de memória sem linha.** Ideia: compilar com `-g` e mapear o offset do trap para a linha via DWARF.
- O tamanho comprimido não é medido pela página (atrás do service worker o navegador só vê o corpo
  descomprimido); os números acima foram medidos direto no CDN e com gzip dos arquivos do .NET.
- Ícone do PWA só em SVG (falta PNG para iOS).
- Editor: CodeMirror básico (Fase 1). Temas, fontes, configurações e autocomplete na Fase 8; realce só de
  Python por enquanto (os trechos de C/C# das caixas de comparação aparecem sem cores).
- **Visualização embutida** na teoria (bloco previsto na especificação) fica para a Fase 4, com o motor de visualização.
- "Revisar hoje" ainda é só "tentados e não resolvidos"; a repetição espaçada vem com as estatísticas (Fase 3).
- O schema aceita exercícios com várias linguagens, mas a página usa só a primeira; o seletor entra quando
  houver exercícios multilinguagem (Problemas gerais, Fase 3).
- O validador só roda Python; C/C++/C# entram junto com o conteúdo delas (para C#: o runner .NET no Node ou `dotnet`).
- O pedaço do editor tem ≈ 530 kB (175 kB gzip); dá para enxugar carregando só as linguagens usadas.
