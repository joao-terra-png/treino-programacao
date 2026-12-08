# Progresso

> Leia também `CLAUDE.md` (arquitetura e decisões) e `docs/ESPECIFICACAO.md` (pedido original).

## Fase atual

**Fase 1 em andamento** (branch `fase-1-python`, ainda sem PR) — trilhas, teoria interativa e
exercícios de Python com correção automática. A sessão parou por limite de uso.

### Feito na Fase 1 (até agora)
- Schema zod (`src/conteudo/schema.ts`), parser da teoria em Markdown estendido (`teoria.ts`: blocos
  `executar`, `preveja`, `quiz`, `lacuna`, `erro-comum`, `comparacao`, `nota`), validação entre arquivos
  (`estrutura.ts`), comparador tolerante (`comparador.ts`) e correção (`correcao.ts`), todos com testes Vitest.
- Validador `npm run validar-conteudo` (Pyodide 314.0.8 do npm no Node, mesmo harness do worker:
  `src/runners/python-harness.ts`), já no CI.
- Editor CodeMirror 6 (`src/editor/Editor.tsx`) com erros sublinhados, Ctrl+Enter / Ctrl+Shift+Enter.
- Dexie (`src/dados/db.ts`): submissões, progresso, rascunhos, teoria vista, último lugar.
- Páginas: Início (continuar / revisar), Trilha, Tópico (teoria + exercícios), Exercício (lado a lado no
  desktop, abas no celular), dicas progressivas e solução liberada após acertar ou N envios.
- Conteúdo: só o tópico 01 (sintaxe e tipos), com 5 exercícios. Testado no navegador (desktop):
  teoria roda e sublinha erro; envio errado mostra a diferença por caso.

### Falta na Fase 1
- Conteúdo dos tópicos 02–13 (≥ 4 exercícios cada). A lista completa de tópicos (títulos e resumos)
  estava em `trilha.json`; foi reduzida ao tópico 01 para os testes passarem. Restaurar: 02 entrada e
  saída, 03 condicionais, 04 laços, 05 funções, 06 listas e tuplas, 07 dicionários e conjuntos,
  08 strings, 09 compreensões, 10 recursão, 11 classes, 12 exceções, 13 biblioteca padrão.
- Documentar o formato no README (exemplo completo) e `content/LEIAME.md`.
- Testar no celular (abas) e o fluxo de acerto/solução; build de produção.
- Atualizar CLAUDE.md (decisões: `.ts` nos imports de `src/conteudo`, fila no `WorkerHost`), PR.

## Fases concluídas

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
- O editor ainda é um `<textarea>`; CodeMirror 6 entra na Fase 1 (básico) e Fase 8 (completo).
