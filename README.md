# Linha de Código

Treino de programação: site estático para treinar as linguagens e disciplinas de Ciência da Computação (UFSCar): trilhas de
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
| `npm run validar-conteudo` | roda as soluções de referência e os blocos da teoria (C# precisa do `build:csharp` antes) |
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
| C# | .NET 10 WebAssembly + Roslyn, gerado neste repositório (`runners/csharp`) | ≈ 9 MB |
| Pseudocódigo | interpretador próprio em TypeScript (`src/pseudo/`) | — (vem com o site) |
| JavaScript | módulo num Web Worker (`prompt()` lê a entrada, `console.log` escreve) | — (o próprio navegador) |
| HTML/CSS/JS | página num iframe isolado (`sandbox="allow-scripts allow-forms"`), com console e API simulada | — |
| SQL | [sql.js](https://sql.js.org) (SQLite em WebAssembly), `.wasm` do jsDelivr | ≈ 690 KB |
| Git (terminal) | [isomorphic-git](https://isomorphic-git.org) num sistema de arquivos em memória + shell simulado (`src/git/`) | ≈ 80 KB (gzip) |

Interface comum: `run(lang, code, stdin, timeoutMs)` → `{ status, stdout, stderr, timeMs }`.
Laço infinito: o worker é encerrado no tempo limite e recriado na próxima execução. No iframe (que pode rodar na mesma
thread da página) os laços ganham uma guarda que para o script depois de 1 s, com a linha do laço.
A página `#/laboratorio` testa e mede os runners; a `#/git` (Guia de Git) tem um terminal livre e a cola de comandos pesquisável.
Detalhes e decisões em [`CLAUDE.md`](CLAUDE.md).

### Pseudocódigo

A trilha de Lógica usa um pseudocódigo no estilo do VisuAlg (maiúsculas e acentos nas palavras-chave não importam):

```
algoritmo "exemplo"
var
   n, i, s: inteiro          // tipos: inteiro, real, caractere, logico
funcao dobro(x: inteiro): inteiro
inicio
   retorne 2 * x
fimfuncao
inicio
   leia(n)
   para i de 1 ate n faca    // também: enquanto/faca/fimenquanto, repita/ate, passo -1
      se i mod 2 = 0 entao   // se/entao/senao/fimse; escolha/caso/outrocaso/fimescolha
         s <- s + dobro(i)
      fimse
   fimpara
   escreval("soma: ", s, " média: ", s / n:0:2)
fimalgoritmo
```

- Atribuição `<-`; comparação `= <> < > <= >=`; `/` dá real, `div` e `mod` são inteiros (truncando, como em C);
  lógicos `nao e ou xou -> <->` (com curto-circuito em `e`/`ou`); `procedimento … fimprocedimento`; `interrompa`.
- Funções prontas: `abs raizq quad exp int arredonda compr maiusc minusc copia pos numpcarac caracpnum`.
- `escreva`/`escreval` juntam os valores sem espaço; `x:w:d` formata com largura e casas.
- Erros de sintaxe e de tipo saem antes de rodar, com a linha e uma explicação (ex.: `=` usado como atribuição);
  laço infinito vira `timeout` por um limite de passos; a pilha de chamadas é limitada.
- O interpretador é um gerador de eventos (`src/pseudo/execucao.ts`): o mesmo código alimenta o runner, o passo a
  passo, o fluxograma e o teste de mesa.

## Visualizações

Motor em `src/visualizacao/`: um algoritmo é um **gerador** que emite passos (desenhos + linha do código +
explicação + variáveis + contadores). O player tem tocar/pausar, passo a frente/atrás, reiniciar, velocidade e uma
barra de posição; o código aparece em pseudocódigo, C, Python e C# com a linha atual marcada. A entrada pode ser
digitada ou gerada (aleatória, ordenada, invertida, quase ordenada). Galeria em `#/visualizacoes`.

Renderizadores genéricos prontos: **vetor** (barras ou caixas, com ponteiros), **pilha**, **fila**, **tabela**,
**memória** (pilha de quadros, heap e dados globais com setas de ponteiros, inclusive penduradas depois do `free`),
**lista ligada** (simples, dupla, circular, com sentinela) e **gráfico** (linhas/barras, escala log, legenda e dica ao
passar o mouse), **árvore** (binária ou com várias chaves por nó, como a árvore B; cores da rubro-negra, notas como o
fator de balanceamento, ponteiros nomeados; layout próprio em `layout.ts`) e **grafo** (dirigido ou não, com pesos,
notas nos vértices e arestas destacadas). A tabela também serve para a PD (células destacadas uma a uma). Diagramas
de tempo e formas de onda chegam com os simuladores.

Nas visualizações de grafos o aluno **desenha o próprio grafo** (`EditorGrafo.tsx`): clique no fundo cria um vértice,
clique em dois vértices cria uma aresta (com o peso do campo ao lado), clique numa aresta a apaga; também dá para
editar como texto.

Os programas de memória em C usam a máquina de `src/visualizacao/memoria.ts` (`quadro`, `variavel`, `vetor`,
`struct`, `malloc`, `free`, `apontar`, `foto`…), que calcula endereços e setas; o gerador só descreve o programa.
A galeria agrupa as visualizações por `grupo` e tem a **corrida de ordenação** (dois algoritmos lado a lado, mesma
entrada e mesmo relógio).

Um passo pode ter um `marco` (`"passada 2"`, `"partição 1"`, `"operação 3"`…): é por ele que os exercícios de estado
perguntam "como fica depois de…?". Os marcos de uma execução não se repetem (há teste).

### Adicionar uma visualização

1. Crie `src/visualizacao/algoritmos/<id>.ts` exportando um objeto `Visualizacao` (`tipos.ts`): `id`, `titulo`,
   `resumo`, `grupo`, `entrada` (`vetor` — com `extra` e `escolha` opcionais —, `texto`, `numeros`, `grafo` ou `nenhuma`),
   `codigos` (as quatro linguagens, ou só C nas de memória) e o gerador `passos`.
2. Em cada código, marque as linhas com rótulos `⟦nome⟧` no fim (vários: `⟦a,b⟧`); o passo diz `linha: 'nome'` e o
   player acende essa linha na linguagem escolhida. Os rótulos saem do texto mostrado.
3. Registre em `src/visualizacao/registro.ts`. O teste `algoritmos.test.ts` confere que todo rótulo usado existe nas
   quatro linguagens; escreva também um teste do estado final (ex.: o vetor ficou ordenado).

## Estatísticas e seus dados

Cada envio fica guardado no navegador (IndexedDB): código, veredito, tempos, dicas vistas. A página
`#/estatisticas` calcula tudo a partir disso: taxa de acerto por trilha, linguagem e tópico, envios até acertar,
tipos de erro, calendário de atividade, sequência de dias, tópicos mais fracos, "Revisar hoje" (repetição espaçada)
e o histórico de cada exercício com o código de cada tentativa.

Não há servidor nem login: para levar o progresso a outro aparelho, use **Estatísticas → Seus dados →
Exportar dados (JSON)** e importe lá (mesclando ou substituindo). O mesmo lugar baixa as soluções aceitas
num `.zip`, em pastas por trilha e tópico, junto com as **Minhas notas** da teoria (um `.md` por tópico, em `notas/`).

Na página de cada tópico, em telas largas, a coluna da direita mostra **Nesta página** (os títulos da teoria, acendendo
conforme a leitura) e **Minhas notas** (texto livre do tópico, salvo no navegador e no backup). No celular as duas ficam
num botão no fim da página.

## Modo Carreira 2010

Opcional: ligue em **Configurações → Modo Carreira** (desligado, nada dele aparece na moldura). Em `#/carreira` os problemas
gerais chegam como e-mails de clientes fictícios de 2010, numa caixa de entrada com as pastas **Caixa de entrada**,
**Resolvidos** e **Ainda não chegaram**. **Atender chamado** abre o problema na tela de exercício de sempre: a submissão é a
mesma dos problemas gerais, então rascunho, progresso, estatísticas, histórico e backup não mudam.

O crachá mostra o cargo (Estagiário, Júnior com 300 XP, Pleno com 1.500, Sênior com 5.000) e o XP, calculado das submissões
(`src/dados/carreira.ts`): o primeiro acerto de cada exercício de trilha vale 10 (+5 sem dica nem solução) e o de cada chamado
vale 30 (+15 sem ajuda). Os chamados fáceis chegam desde o começo, os médios a partir de Júnior e os difíceis a partir de Pleno.

## Temas, sons, editor e busca

O visual é o **Aero** (estilo Windows Vista/7), com **Aero Noite** e **Aero Básico** (sem transparência). Em
**Configurações** (`#/configuracoes`) dá para trocar o tema, o papel de parede e ligar os sons (desligados por padrão).
Com os sons ligados, o player das visualizações toca uma nota por passo ao usar "Tocar" (a altura segue o valor
comparado, trocado ou visitado; o botão "Som dos passos" silencia só o player).

A seção **Editor** das Configurações tem prévia ao vivo: cores do código (Aero, One Dark, GitHub Claro), fonte (Consolas,
JetBrains Mono, Fira Code com ligaduras, Cascadia Code), tamanho, altura da linha, tab de 2 ou 4 espaços e quebra de linha.
O autocomplete sugere palavras-chave, trechos prontos (`for`, `if`, `main`, `Main`, `cw`, `printf`, `algoritmo`…) e os nomes
do próprio código; Ctrl+Espaço abre as sugestões, Enter aceita e Tab pula para o próximo campo do trecho.
Em JavaScript e nos `<script>` do HTML há também a **camada 2**: o TypeScript (baixado do jsDelivr na primeira vez, alguns MB,
num worker) sugere métodos do DOM e dos objetos com a assinatura e a documentação, mostra o tipo ao passar o mouse e
sublinha erros (mensagens em português).
**Ctrl+K** (ou `/`) abre a busca de trilhas, tópicos, exercícios e problemas. O índice da busca é gerado no build a partir de
`content/` (`virtual:indice-conteudo` no `vite.config.ts`), então conteúdo novo aparece sozinho.

## Adicionar conteúdo

Todo o conteúdo fica em `content/`, separado do código: para criar um tópico ou exercício não é preciso
mexer em `src/`. O formato é validado por um schema zod (`src/conteudo/schema.ts`) e pelo parser da teoria
(`src/conteudo/teoria.ts`).

```
content/linguagens/python/
├── trilha.json                     título, linguagem e a lista (ordenada) de tópicos
├── 01-sintaxe-e-tipos/
│   ├── teoria.md                   Markdown estendido com blocos interativos
│   └── exercicios.json             exercícios corrigidos pela saída
└── 02-entrada-e-saida/ …
```

O id da trilha é o nome da pasta que tem o `trilha.json` (`python`); o id do tópico é o nome da pasta
sem o número (`sintaxe-e-tipos`). As URLs ficam `#/trilha/python/sintaxe-e-tipos/py-sintaxe-01`.
Uma trilha nova também precisa de uma entrada em `src/trilhas.ts` (título e descrição do cartão da tela inicial).

### `trilha.json`

```json
{
  "titulo": "Python",
  "descricao": "Da sintaxe às classes, com exercícios corrigidos na hora.",
  "linguagem": "python",
  "topicos": [
    { "pasta": "01-sintaxe-e-tipos", "titulo": "Sintaxe e tipos", "resumo": "Variáveis, tipos, operadores e conversões." }
  ]
}
```

`linguagem` é a linguagem padrão dos trechos de código da teoria (`python`, `c`, `cpp`, `csharp`, `pseudocodigo`,
`javascript` ou `html`).
Toda pasta de tópico precisa estar listada, com `teoria.md` e `exercicios.json`. Exceção: um tópico com `"guia": true` (só
teoria, como os guias "rode no seu PC") **não** tem `exercicios.json` e conta como concluído quando a teoria é vista.

### `exercicios.json` (exemplo completo)

Campos com texto de várias linhas (enunciado, código, entrada, saída, dicas) aceitam uma string ou uma
**lista de linhas**, que é juntada com `\n` — bem mais fácil de ler do que uma string cheia de `\n`.

```json
{
  "exercicios": [
    {
      "id": "py-sintaxe-02",
      "titulo": "Quociente e resto",
      "dificuldade": "facil",
      "enunciado": [
        "Leia dois inteiros positivos `a` e `b` (um por linha) e imprima, em linhas separadas,",
        "o **quociente inteiro** e o **resto** da divisão de `a` por `b`."
      ],
      "linguagens": ["python"],
      "codigoInicial": { "python": ["a = int(input())", "b = int(input())", ""] },
      "testes": [
        { "entrada": ["17", "5"], "saida": ["3", "2"] },
        { "entrada": ["3", "10"], "saida": ["0", "3"], "oculto": true }
      ],
      "dicas": [
        "Python tem um operador para divisão inteira e outro para o resto.",
        "Use `a // b` e `a % b`, cada um num `print`."
      ],
      "solucao": { "python": ["a = int(input())", "b = int(input())", "print(a // b)", "print(a % b)"] },
      "tentativasParaSolucao": 3,
      "tempoLimiteMs": 5000
    }
  ]
}
```

| Campo | Obrigatório | Significado |
|---|---|---|
| `id` | sim | único em todo o site; letras minúsculas, números e hífens |
| `titulo`, `enunciado` | sim | o enunciado é Markdown |
| `dificuldade` | sim | `facil`, `medio` ou `dificil` |
| `linguagens` | sim | linguagens aceitas; a primeira é a padrão |
| `codigoInicial` | não | código que já vem no editor, por linguagem |
| `testes` | sim | `entrada` (stdin, padrão vazio), `saida` (stdout esperado) e `oculto` (padrão `false`); pelo menos um visível |
| `dicas` | não | mostradas uma por vez, na ordem |
| `solucao` | sim | solução de referência para cada linguagem de `linguagens` |
| `tentativasParaSolucao` | não | envios errados até liberar a solução (padrão 3; ela também libera ao acertar) |
| `tempoLimiteMs` | não | tempo limite por caso de teste (padrão 5000, máximo 30000) |

A saída é comparada sem ligar para espaços no fim das linhas, `\r\n` e quebras de linha no final;
o resto (maiúsculas, espaços no meio, linhas vazias no meio) precisa bater. Cada tópico precisa de pelo
menos **4 exercícios** com pelo menos duas dificuldades diferentes.

### Problemas gerais (`content/problemas/problemas.json`)

Um único arquivo `{ "exercicios": [ … ] }` com o mesmo formato acima, mais o campo **`tags`**. Regras extras:

- cada problema aceita **as quatro linguagens** (`["python", "csharp", "c", "cpp"]`), com `solucao` em todas;
  o aluno escolhe a linguagem na página e cada uma tem o seu rascunho;
- pelo menos uma tag, da lista fechada `TAGS` em `src/conteudo/schema.ts` (`strings`, `matematica`, `simulacao`,
  `ordenacao`, `recursao`, `grafos`, `programacao-dinamica`; para criar uma nova, acrescente-a lá com o rótulo).
  A primeira tag é o "tópico" do problema nas estatísticas;
- pelo menos **15 problemas**, ids únicos em todo o site;
- entrada e saída simples, sem nada específico de uma linguagem (ex.: números com ponto decimal, sem `locale`).

As URLs ficam `#/problemas/<id>`.

### Chamados do Modo Carreira (`content/carreira/chamados.json`)

`{ "chamados": [ … ] }`, um por problema geral. Cada chamado embrulha um problema que já existe num e-mail:

```json
{
  "id": "letreiro-da-padaria",
  "tipo": "problema",
  "problema": "palindromo-frase",
  "de": "Dona Lurdes",
  "empresa": "Padaria Pão da Vó",
  "assunto": "O letreiro da vitrine aceita frase de trás pra frente?",
  "chegada": "2010-03-01T09:12",
  "mensagem": ["Bom dia, moço do computador!", "", "…"]
}
```

`tipo` hoje só aceita `"problema"` (a Fase 21 acrescenta os chamados de pentest). `chegada` é uma data de 2010; a mensagem é
Markdown e não precisa repetir o enunciado (ele aparece ao atender). Pessoas e empresas são fictícias. O teste do schema e o
validador conferem que cada `problema` existe e aparece em um chamado só.

### Exercícios Web (`correcao: "dom"`) e módulos prontos

Na trilha Web (`content/web/`, `linguagem: "html"` no `trilha.json`) o aluno escreve **uma página inteira** (HTML com
`<style>` e `<script>`) e vê a prévia ao vivo. A correção roda cada **verificação** numa página nova (iframe isolado, 800×600
por padrão), depois de ela carregar, com estes ajudantes: `$`, `$$` (array), `afirmar(condição, mensagem)`, `texto(alvo)`,
`estilo(alvo, propriedade)` (valor calculado: cores sempre em `rgb(…)`), `clicar`, `digitar(alvo, valor)`, `tecla(alvo, key)`,
`enviar(form)`, `esperar(ms)`, `esperarAte(() => condição, mensagem)`, `saida()` (o console) e `calmo()` (espera timers e fetch).

```json
{
  "id": "web-ev-01", "titulo": "Contador", "dificuldade": "facil", "enunciado": "…",
  "correcao": "dom",
  "linguagens": ["html"],
  "codigoInicial": { "html": ["<!DOCTYPE html>", "…"] },
  "verificacoes": [
    { "descricao": "+ soma 1", "codigo": "await clicar('#mais'); afirmar(texto('#valor') === '1', `O valor é ${texto('#valor')}.`);" },
    { "descricao": "Funciona no celular", "largura": 375, "codigo": "…", "oculto": true }
  ],
  "solucao": { "html": ["…"] }
}
```

- `linguagens` é sempre `["html"]`, sem `testes`; pelo menos uma verificação visível. A mensagem do `afirmar` é o que o aluno vê:
  diga o que foi encontrado, não a resposta.
- `largura` (280–1600) testa a página numa janela daquele tamanho (responsividade).
- Na página há uma **API REST simulada** em `fetch('/api/…')`: `usuarios` (leitura), `tarefas` (GET com `?feita=`, POST, PUT,
  DELETE), `lento` (1 s) e `erro` (500). Ela recomeça a cada execução.
- **Exercícios de JavaScript "de console"** usam `linguagens: ["javascript"]` e `testes` normais: `prompt()` lê uma linha da entrada
  e `console.log` escreve na saída.
- **`modulos`** (JavaScript e HTML): arquivos prontos que o código importa com `import { x } from './nome.js'`. O nome segue
  `./[letras-e-hifens].js`; um módulo pode importar os anteriores da lista. Eles aparecem acima do editor.

```json
"modulos": { "./dinheiro.js": ["export function formatarPreco(v) {", "  return 'R$ ' + v.toFixed(2).replace('.', ',');", "}"] }
```

Na teoria, ` ```html ` num bloco `executar` mostra o código com a prévia ao lado; ` ```javascript ` roda no console.

### Exercícios de Git (`correcao: "git"`)

Na trilha de Git (`content/git/`, `linguagem: "git"`) o aluno usa um **terminal** com Git de verdade (isomorphic-git) e um
shell simulado (`ls`, `cd`, `cat`, `echo > arquivo`, `mkdir`, `mv`, `rm`, `nano`…), com o grafo de commits e o estado dos
arquivos ao lado. A `preparacao` (oculta) monta o cenário; a correção olha o **estado final do repositório** com estes ajudantes:
`afirmar(condição, mensagem)`, `existeRepo()`, `comandos` (o que o aluno digitou), `oid(rev)`, `commits(rev)` (`{ oid, titulo,
mensagem, pais, autor }`, do mais novo ao mais antigo), `ramoAtual()`, `ramos()`, `tags()`, `exclusivos(rev, base)`,
`ancestral(a, b)`, `arquivo(caminho)` (na pasta), `existe(caminho)`, `arquivosNoCommit(rev)`, `noCommit(rev, caminho)`,
`estado()` (`preparados`, `naoPreparados`, `naoRastreados`, `conflitos`, `limpo`), `rastreado`, `ignorado`, `emMerge()`,
`stashes()`, `config(chave)`, `remotos()` e `remoto(ramo, nome = 'origin')` (o oid no "GitHub", não o `origin/x` local).

```json
{
  "id": "git-merge-02", "titulo": "Feature com --no-ff", "dificuldade": "facil", "enunciado": "…",
  "correcao": "git",
  "linguagens": ["git"],
  "pasta": "~/projeto",
  "preparacao": ["git init -q projeto", "cd projeto", "echo \"# Projeto\" > README.md", "git add .", "git commit -qm \"Primeiro commit\""],
  "verificacoes": [
    { "descricao": "O último commit da main é um merge da feature", "codigo": "const [m] = await commits('main'); afirmar(m && m.pais.length === 2, 'O último commit não é um merge.');" }
  ],
  "solucao": { "git": ["git switch -c feature", "…", "git switch main", "git merge --no-ff feature"] }
}
```

- `pasta` (padrão `~/projeto`) é o repositório que as verificações olham e que o painel mostra. Sem `codigoInicial` e sem `testes`.
- O "GitHub" é simulado: `https://github.com/u/r.git` e `git@github.com:u/r.git` são o repositório *bare* `/github/u/r.git`
  (crie com `git init -q --bare /github/u/r.git` na preparação). Para simular um colega, clone em `/tmp/colega`, faça commits,
  `git push` e apague a pasta.
- O shell tem `&&`, `||` e `;`; `-q` silencia os comandos do git. Um comando que falha para a preparação, então um merge com conflito
  proposital vai como `git merge x || true`.
- O relógio dos commits é fixo (cada commit soma 1 minuto), então os hashes se repetem: dá para escrever hashes nas saídas da teoria e
  nas soluções.
- O validador roda a solução numa sessão preparada (deve ser aceita) e avisa se a preparação sozinha já passa.

### Exercícios de back-end (Express simulado)

Na trilha Web, um código JavaScript que faz `import express from 'express'` recebe uma simulação do Express no lugar do
pacote. A **entrada** é a lista de requisições, uma por linha: `MÉTODO caminho [corpo]`; linhas recuadas logo abaixo são
cabeçalhos dessa requisição; linhas vazias e `#` são ignoradas. Cada resposta sai numa linha: `MÉTODO caminho → status corpo`.
Os exercícios usam a correção comum (`testes` com `entrada`/`saida`):

```json
{ "entrada": ["GET /tarefas/9", "POST /tarefas {\"titulo\": \"Ler\"}", "GET /privado", "  Authorization: Bearer abc"],
  "saida": ["GET /tarefas/9 → 404 {\"erro\":\"não encontrada\"}", "POST /tarefas → 201 {\"id\":2,\"titulo\":\"Ler\"}", "GET /privado → 200 ok"] }
```

Funciona: `get/post/put/patch/delete/use`, `:params`, `req.query`, `req.headers`/`req.get`, `express.json()`, `res.status/json/send/
sendStatus/set/end`, middlewares, tratadores de erro de 4 parâmetros, `async` (erro rejeitado vai para o tratador) e os 404/500 padrão.

### Exercícios de SQL (`correcao: "sql"`)

```json
{
  "id": "web-sql-filtrar-baratos", "titulo": "Até 50 reais", "dificuldade": "facil", "enunciado": "…",
  "linguagens": ["sql"], "correcao": "sql",
  "banco": "loja",
  "variacoes": ["UPDATE produtos SET preco = 49.99 WHERE id = 5;"],
  "solucao": { "sql": "SELECT nome, preco FROM produtos WHERE preco < 50;" }
}
```

- `banco` é um arquivo de `content/bancos/` (`loja`, `escola`); sem ele, o banco começa vazio. As tabelas aparecem no enunciado.
- A correção roda a solução e a consulta do aluno e compara a **última tabela** de cada uma. Nomes de coluna não contam; a
  ordem das linhas só conta se a solução tem `ORDER BY`.
- `variacoes`: SQL rodado depois do banco, um caso oculto cada (pega quem "decora" a resposta). O validador avisa se uma
  variação não muda o resultado.
- `conferir`: para exercícios que mudam dados ou criam tabelas, a consulta que o corretor roda depois do código do aluno
  (ex.: `SELECT * FROM clientes;` ou `SELECT ... FROM pragma_table_info('livros');`). Diga no enunciado qual é.
- Sem `testes`. Na teoria, um bloco ```sql com uma ```entrada `.banco loja` carrega o banco antes do código.

### Exercícios de AOC (`riscv`, `expressao`, `circuito`, `fsm`)

```json
{
  "id": "aoc-vet-01", "titulo": "Somar o vetor", "dificuldade": "facil", "enunciado": "…",
  "linguagens": ["riscv"], "correcao": "riscv",
  "codigoInicial": { "riscv": ".text\nmain:\n    # seu código aqui\n\n.data\nn: .word 6\nv: .word 5, -2, 9, 0, 9, 3\n    .space 16\nsoma: .word 0\n" },
  "solucao": { "riscv": "…" },
  "conferir": "soma",
  "variacoes": ["n = 4\nv = -1 -8 -3 -4", "entrada = \"5\\n3\""]
}
```

- **`riscv`**: roda a solução e o código do aluno e compara o estado final dos itens de `conferir`: registradores (`a0`), rótulos
  (`soma` = 1 palavra, `v:6` = 6 palavras, `tabela:8b` = 8 bytes, `msg:texto` = texto até o `\0`), `saida` (das ecalls), `leds` e
  `hex` (a placa). `entrada` é a entrada das ecalls de leitura. Cada `variacao` é um caso oculto no envio, com linhas
  `nome = valor`: registrador (`a0 = 5`), rótulo (`v = 1 2 3` em palavras; `msg = "texto"` em bytes com o `\0`), chaves e botões
  (`sw = 0b101`, `key = 0b1110`) e `entrada = "…"`. Deixe `.space` depois de rótulos que uma variação pode aumentar. O validador
  avisa se uma variação não muda o estado conferido e se o código inicial já passa. O item `bolhas` compara as bolhas de dados no
  pipeline (com forwarding) com as da solução: serve para "reordene as instruções para tirar as bolhas".
- **`expressao`** (linguagem `digital`): `funcao` em mintermos com don't cares opcionais (`m(1,3,5) + d(7)`), `variaveis`
  (até 4, letras maiúsculas) e `minimizar: true` para exigir a soma de produtos mínima. A solução é uma expressão (`A'B + C`).
- **`circuito`**: a solução e o `codigoInicial` (obrigatório, com as mesmas entradas e saídas) são circuitos em texto, uma peça
  por linha: `entrada A @ 20,40`, `p1 = nand A B @ 140,60`, `saida S = p1 @ 300,60` (`@ x,y` opcional; `saida S = -` desligada).
  `portas` limita a paleta (`["nand"]`) e `maxPortas` o número de portas. Compara a tabela-verdade.
- **`fsm`**: máquina em texto (`moore` ou `mealy`, `entradas 0 1`, `estado A 0`, `inicio A`, `A 1 -> B` ou, na Mealy,
  `A 1 -> B / 1`). A correção procura uma sequência de entradas que diferencie a máquina do aluno da solução.

### Exercícios de simulação do processador (`correcao: "simulacao"`)

```json
{
  "id": "aoc-haz-01", "titulo": "Sem forwarding", "dificuldade": "facil",
  "enunciado": "…",
  "linguagens": ["riscv"], "correcao": "simulacao", "simulador": "pipeline",
  "entrada": [".text", "    li t1, 10", "    add t0, t1, t1"],
  "opcoes": { "forwarding": false },
  "perguntas": [{ "campo": "bolhas-dados", "texto": "Quantas bolhas de dados?" }, { "campo": "EX 2", "texto": "Ciclo do EX da instrução 2" }]
}
```

A resposta de cada pergunta é calculada pelo simulador (`src/organizacao/perguntas.ts`); não há testes nem solução. A `entrada`
é o programa RISC-V (ou, na cache, os endereços: `0x10 4 E:0x20`, com `E:` para escrita). Campos e opções:

- **`datapath`** (a última instrução executada, ou `passo: n`): os sinais (`RegWrite`, `ImmSrc`, `ALUSrc`, `ALUControl`, `MemWrite`,
  `ResultSrc`, `Branch`, `Jump`, `PCSrc`), `sinais` (todos), `imediato`, `alu`, `endereco`, `resultado`, `proximo-pc`, `instrucao`.
- **`pipeline`** (`forwarding`, `predicao`: `parar`, `nao-tomado`, `1-bit`, `2-bits`): `ciclos`, `cpi`, `instrucoes`, `bolhas`,
  `bolhas-dados`, `bolhas-controle`, `adiantamentos`, `descartadas`, `previsoes-erradas`, `ciclos-multiciclo` e `IF n`…`WB n` (o
  ciclo da instrução n naquele estágio).
- **`cache`** (`tamanho`, `bloco`, `vias` (número ou `"total"`), `substituicao` LRU/FIFO, `escrita` write-back/write-through,
  `fonte: "programa"` para usar os loads e stores do programa; `tempoAcerto` e `penalidade` para o AMAT): `acertos`, `falhas`,
  `taxa-acertos`, `taxa-falhas`, `resultados` (H/M), `conjuntos`, `tags`, `bits` (tag índice deslocamento), `blocos-lidos`,
  `escritas-memoria`, `falhas-compulsorias`, `falhas-capacidade`, `falhas-conflito`, `amat`.
- **`desempenho`** (sem `entrada`; `instrucoes`, `cpi` ou `mix` (`"alu 50% 1, load 20% 5"`), `frequencia` em Hz, `unidade`
  s/ms/us/ns, e para comparar `instrucoesB`, `cpiB`, `mixB`, `frequenciaB`; `fracao` e `fator` para Amdahl): `cpi`, `ciclos`,
  `tempo`, `tempo-b`, `aceleracao`, `speedup`, `limite`.

### Exercícios de eletrônica (`correcao: "medidas"` e `simulacao` com `circuito`, `cores`, `protoboard`)

Os circuitos são texto, uma peça por linha, com os pontos da grade (`x,y`, 20 px cada):

```
V V1 4,4 4,12 5          fonte: + no primeiro ponto
F F1 4,4 4,12 5 1k 25    onda quadrada: amplitude, frequência, ciclo de trabalho (%)
R R1 4,4 12,4 4k7        resistor (valores com prefixo: 220, 4k7, 1.2k, 1M)
C C1 12,4 12,12 100u 9   capacitor (tensão inicial opcional); L = indutor (corrente inicial opcional)
D LED1 12,4 12,12 verde  diodo do anodo ao catodo: diodo, vermelho, amarelo, verde, azul, branco
S S1 8,2 8,4 aberta      chave (aberta/fechada)
P P1 10,4 10,10 10k 0.5  potenciômetro (posição do cursor, 0 a 1; o cursor fica 2 pontos à direita)
Q Q1 12,8 100            NPN: base em x,y; coletor em x+2,y−2; emissor em x+2,y+2; β opcional
W 4,12 12,12             fio (só liga pelas pontas)
G 4,12                   terra
N Vout 12,4              rótulo (nome de um ponto)
```

**`medidas`**: o aluno monta ou ajusta o circuito (`codigoInicial.circuito`) e a correção mede. `solucao.circuito` é obrigatória
(o validador confere que ela passa), `pecas` lista as peças que não podem mudar (tipo, valor, modelo), e cada medida é
`V(peça)`, `I(peça)`, `P(peça)`, `Vbe`/`Ib` (transistor), `V(rótulo)`; `Vmed`/`Imed`/`Pmed` = média no PWM; `@2ms` = no instante;
a unidade no fim (`mA`, `mW`, `uA`). Faixa por `min`/`max`, ou `valor` com `tolerancia` (padrão 2%); `texto` descreve a medida.

```json
{
  "linguagens": ["circuito"], "correcao": "medidas",
  "codigoInicial": { "circuito": ["V V1 4,4 4,12 9", "…"] }, "solucao": { "circuito": ["…"] },
  "medidas": [{ "medida": "I(LED1) mA", "min": 10, "max": 15 }], "pecas": "V1 LED1"
}
```

**`simulacao`** (mesmo formato da seção anterior, `linguagens: ["circuito"]`):

- **`circuito`**: a `entrada` é o circuito, desenhado sem valores medidos; os campos são medidas como acima (`I(R1) mA`, `V(A)`,
  `V(C1)@1s`, `Vmed(F1)`). Depois de responder, o aluno pode mexer no circuito.
- **`cores`**: a `entrada` são as faixas (`amarelo violeta laranja ouro`) ou um valor (`4k7`; `opcoes.faixas` 4 ou 5,
  `opcoes.tolerancia`); campos `resistencia` (com `kΩ`/`MΩ` opcional), `minimo`, `maximo`, `tolerancia`, `comercial` (E12
  acima) e `cores`.
- **`protoboard`** (sem `entrada`): `ligados a5 e5` → `sim`/`nao` (colunas 1–30, linhas a–j, trilhas `S+ S- I+ I-`).

### Exercícios de Arduino (`correcao: "arduino"`)

O sketch e a solução rodam no simulador da placa (`src/arduino/`) com o tempo simulado, em cada cenário, e a correção compara
o que acontece no que o `observar` lista (padrão `pinos serial`; também `lcd`, `servo`, `tom` ou pinos como `D13 A0`). O tempo
tem folga de max(3 ms, 2%); a serial é comparada por linhas; no LCD contam só as telas que ficam 5 ms ou mais.

```json
{
  "linguagens": ["arduino"], "correcao": "arduino",
  "componentes": "botao D2\nled D8 verde",
  "cenarios": [
    { "nome": "Aperta de 1 s a 2 s", "roteiro": ["duracao=3s", "1000 D2=0", "2000 D2=solto"] },
    { "roteiro": "duracao=3s; 500 serial=42", "oculto": true }
  ],
  "observar": "D8",
  "solucao": { "arduino": ["void setup() { … }", "void loop() { … }"] }
}
```

- **Roteiro**: itens separados por `;` ou por linha, `[tempo] alvo=valor` (tempo em ms, `2.5s`; sem tempo = 0). Alvos: `D0`–`D13`
  (`0`/`1`/`HIGH`/`LOW`/`solto`), `A0`–`A5` (0–1023), `serial=texto` (com `\n` no fim; entre aspas, exatamente o texto),
  `distancia=cm` (ultrassom) e `duracao=5s` (padrão 5 s).
- **Componentes** (texto, um por linha ou separados por `;`): `led D13 [cor]`, `rgb D9 D10 D11`, `botao D2`, `pot A0`, `ldr A1`,
  `temperatura A0`, `buzzer D8`, `servo D9`, `lcd [RS E D4 D5 D6 D7]` (padrão 12 11 5 4 3 2), `seg7 a b c d e f g`,
  `ultrassom trig echo`, `motor en in1 in2`. Também valem em exercícios de outras correções com `linguagens: ["arduino"]`.
- O validador roda a solução contra ela mesma em cada cenário e avisa se o código inicial já passa ou se a simulação foi cortada.

### Exercícios de robô (`correcao: "robo"`)

O sketch (Arduino com a `Robo.h`) dirige o robô em cada arena e passa quando cumpre **todos os objetivos** dela; não há
comparação com a solução (o caminho pode ser outro). As arenas `oculto` só rodam no envio.

```json
{
  "linguagens": ["arduino"], "correcao": "robo",
  "arenas": [
    { "nome": "Parede a 150 cm", "arena": ["arena 200 80", "inicio 20 40 0", "parede 150 0 150 80", "objetivo posicao 130 40 4"] },
    { "arena": "…", "oculto": true }
  ],
  "solucao": { "arduino": ["#include <Robo.h>", "…"] }
}
```

- **Arena** (texto, centímetros, y para cima, uma peça por linha; `#` comenta): `arena largura altura` (a primeira),
  `inicio x y graus`, `linha x y x y …` (fita preta de 2 cm), `parede x1 y1 x2 y2`, `caixa x y largura altura`, `objeto x y`,
  `chegada x y raio`, `vaga x y largura altura graus`, `tempo 30s`, `ruido 0.02` (desvio dos sensores, fração do fundo de escala).
- **Objetivos**: `chegar`, `coletar`, `estacionar` (dentro da vaga, ±15°), `linha 90` (% do caminho a até 4 cm da fita),
  `batidas 0` (no máximo), `posicao x y raio` e `angulo graus tolerancia` (os três últimos de estado: o robô precisa estar parado
  no fim). A simulação acaba quando os objetivos de chegar, coletar e parar foram cumpridos, ou no `tempo`.
- O validador roda a solução (precisa cumprir tudo) e o código inicial (não pode cumprir).

### Exercícios de SystemVerilog (`correcao: "verilog"`)

```json
{
  "id": "aoc-sv-10", "titulo": "Contador de ciclos", "dificuldade": "facil", "enunciado": "…",
  "linguagens": ["verilog"], "correcao": "verilog",
  "codigoInicial": { "verilog": "module top(…); … endmodule" },
  "solucao": { "verilog": "…" },
  "vetores": [
    { "nome": "5 ciclos", "ciclos": 5, "esperado": { "LEDR": 5 } },
    { "nome": "reset", "entradas": { "KEY": 14 }, "ciclos": 1, "esperado": { "LEDR": 0, "HEX": "00" } },
    { "ciclos": 1021, "esperado": { "LEDR": 0 }, "oculto": true }
  ]
}
```

O circuito roda no **simulador DE0-CV** (iframe no modo embutido, comando `rodarVetores`): os vetores rodam **em sequência**
(cada um continua o anterior, a partir do estado inicial com `SW = 0` e os botões soltos). Cada vetor aplica as `entradas`
(`SW`, `KEY` ativo em 0), avança `ciclos` ciclos do `CLOCK_50` (0 = só a lógica combinacional) e confere `esperado`: `LEDR`
(número, `"0b…"` ou `"0x…"`, `?` = não importa), `HEX` (texto lido da direita: `"05"` confere HEX1 e HEX0) e `sinais`
internos. O primeiro vetor é visível e os ocultos ficam no fim. O módulo principal é `top`; com `` `ifdef SIM `` o circuito
pode usar valores menores no simulador. Fique no subconjunto do Yosys: `logic`, `always_ff`, `always_comb`, `enum`, `typedef`,
`struct packed`; sem `import pkg::*`, sem `return` em função. O validador precisa de internet (carrega o simulador do GitHub
Pages) e do Chrome/Edge.

### Exercícios com vários arquivos

Em C, C++, C# e SystemVerilog o código (inicial e solução) pode ser um **pacote**: arquivos separados por linhas
`// ===== arquivo: nome.ext =====`, com ` (pronto)` no fim para um arquivo só de leitura. O editor mostra uma aba por arquivo;
rascunhos, submissões, histórico e backup guardam o pacote inteiro como um texto, e o zip das soluções vira uma pasta.

```json
"codigoInicial": { "c": [
  "// ===== arquivo: fila.c =====",
  "#include \"fila.h\"",
  "",
  "// ===== arquivo: fila.h (pronto) =====",
  "typedef struct Fila Fila;",
  "…"
] }
```

C compila todos os `.c` juntos (os `.h` ficam no mesmo diretório); C# põe cada `.cs` numa árvore de sintaxe (as mensagens
dizem o arquivo); Verilog manda todos os arquivos ao simulador (`.hex` para `$readmemh`, testbenches `tb_*.sv` ignorados na
síntese). Extensões aceitas: `.c`/`.h`, `.cpp`/`.h`/`.hpp`, `.cs`, `.sv`/`.v`/`.svh`/`.hex`/`.mem`. Os arquivos prontos voltam
ao original no envio.

### Exercícios de teste de mesa e tabela-verdade

Com `"correcao": "teste-de-mesa"` ou `"correcao": "tabela-verdade"` o exercício não tem editor: o aluno preenche
uma tabela e a resposta é **calculada** (pelo interpretador ou pela expressão), então não há `testes` nem `solucao`.

```json
{ "id": "log-mesa-02", "titulo": "MDC de Euclides", "dificuldade": "medio", "enunciado": "…",
  "correcao": "teste-de-mesa", "algoritmo": ["algoritmo \"euclides\"", "…"], "entrada": ["48", "18"],
  "colunas": ["a", "b", "condição"] }

{ "id": "log-tab-02", "titulo": "Três variáveis", "dificuldade": "medio", "enunciado": "…",
  "correcao": "tabela-verdade", "expressao": "(p ou q) e nao r" }
```

- Teste de mesa: uma linha por passo que muda uma variável acompanhada, testa uma condição (`condição`, V/F) ou
  escreve algo (`saída`). `colunas` é opcional (padrão: todas as variáveis do programa principal + `condição` +
  `saída`); no máximo 80 linhas. Respostas aceitam `3`/`3.0`/`3,0`, texto com ou sem aspas e V/F/verdadeiro/falso.
- Tabela-verdade: colunas para cada subexpressão, até 5 variáveis.
- Cada "Enviar" vira uma submissão (linguagem `pseudocodigo`, com a tabela como texto); as células erradas são
  marcadas sem mostrar o valor certo, que libera como a solução (ao acertar ou depois de `tentativasParaSolucao`).

### Exercícios "qual o estado depois do passo X?"

Com `"correcao": "estado"` o aluno vê o código e o estado inicial de uma visualização e escreve o vetor, a lista
(do início ao fim), a pilha (da base ao topo) ou a fila depois de cada **marco** pedido — ou o valor de uma variável
(`campo`). A resposta sai do próprio gerador; não há `testes` nem `solucao`.

```json
{ "id": "aed-ord-e1", "titulo": "Bubble sort: passada a passada", "dificuldade": "facil", "enunciado": "…",
  "linguagens": ["c"], "correcao": "estado", "visualizacao": "bubble-sort", "entrada": "6 3 8 1 5",
  "perguntas": [{ "marco": "passada 1" }, { "marco": "passada 2" },
                { "marco": "iteração 1", "campo": "meio", "texto": "Valor de meio na 1ª iteração" }] }
```

- `entrada` usa o formato da cerca ```` ```entrada ```` do bloco `visualizar`; `desenho` escolhe qual desenho do passo
  (padrão: o primeiro vetor, lista, pilha, fila ou árvore — grafos e tabelas não viram resposta).
- Árvores são respondidas em **pré-ordem** (raiz, esquerda, direita; determina a forma de uma árvore de busca); na
  rubro-negra cada chave leva a cor, como `20P 10V 30V`; nós com várias chaves (árvore B) entram com todas.
- Posições ainda vazias aparecem como `-` (tabela de dispersão, `dp` do troco, prefixos). O validador recusa respostas
  com valor vazio ou `∞` (escolha outro marco) e opções da entrada que não existem.
- A comparação aceita espaços, vírgulas, `;` e setas como separadores. O código mostrado é o da primeira linguagem de
  `linguagens` que a visualização tem.
- O validador confere que a visualização existe, que a entrada é válida e que cada marco acontece com ela.

### `teoria.md`: Markdown estendido

Markdown comum (GitHub Flavored, com tabelas) mais blocos interativos entre `:::tipo` e `:::`.
Trechos de código sem linguagem usam a `linguagem` da trilha.

````markdown
:::executar
Texto opcional antes do código.
```python
nome = input()
print("Olá,", nome)
```
```entrada
Ana
```
:::

:::executar erro
```python
print(1 / 0)
```
:::

:::preveja
O que este programa imprime?
```python
print(7 // 2)
```
```saida
3
```
:::

:::quiz
Qual é o tipo de `10 / 5`?
- [ ] `int`
- [x] `float`
---
Explicação mostrada depois que o aluno acerta.
:::

:::lacuna
```python
total = 135
print(total [[//]] 60, total [[%|% ]] 60)
```
```saida
2 15
```
:::

:::erro-comum Título da caixa
Texto em Markdown (pode ter código).
:::

:::comparacao C
```c
int x = 1;
```
:::

:::nota Título opcional
Texto.
:::

:::visualizar bubble-sort
Texto opcional. A cerca `entrada` é opcional (vetor numa linha; o valor procurado na linha seguinte).
```entrada
5 1 4 2 8
```
:::

:::visualizar dijkstra
Grafos: arestas `A-B` (vértices A a J), `:peso` quando a visualização usa pesos, uma letra sozinha é um vértice
isolado. Nos dirigidos, `A-B` é A → B. Até 20 arestas; a origem é sempre A e os vizinhos são vistos em ordem alfabética.
```entrada
A-B:4 A-D:2 B-D:1 C-F:3 E
```
:::

:::passo-a-passo
```
algoritmo "x"
...
```
```entrada
3
```
:::

:::fluxograma
(o mesmo formato do passo-a-passo; também `:::passo-a-passo fluxograma`)
:::

:::teste-de-mesa n, s, condição
(programa em pseudocódigo e entrada opcional; as colunas são opcionais)
:::

:::tabela-verdade
```expressao
p e (q ou nao r)
```
:::

:::complexidade n nlogn n2 2n
(gráfico das funções de crescimento; sem argumentos: 1, log n, n, n log n, n², 2ⁿ. Também n3 e nfat)
:::

:::teorema-mestre 2 2 1
(calculadora de T(n) = a·T(n/b) + Θ(n^k), passo a passo e com a árvore de recursão)
:::

:::medicao insertion merge quick
(medição de tempo e comparações no navegador, com a curva teórica ajustada)
:::

:::corrida insertion-sort merge-sort
(corrida de dois algoritmos de ordenação; argumentos opcionais)
:::

:::terminal
Texto opcional: o que experimentar.
```preparacao
git init -q projeto
cd projeto
```
:::

:::riscv
Texto opcional.
```riscv
.text
main:
    li a0, 42
```
```entrada
5
```
:::

:::karnaugh A B C
```funcao
m(3,5,6,7)
```
:::

:::circuito
```circuito
entrada A
entrada B
p1 = and A B
saida S = p1
```
:::

:::decodificador lw t0, 8(sp)
:::

:::ieee754 -6.25
:::

:::pipeline sem-forwarding 2-bits
```riscv
.text
    li  t1, 10
    add t0, t1, t1
```
:::

:::cache tamanho=64 bloco=16 vias=2 LRU write-back
```enderecos
0x00 0x40 E:0x00
```
:::

:::desempenho amdahl fracao=0.8 fator=4
:::

:::eletrico pecas=R,V,W,G,LED
```circuito
V V1 4,4 4,12 5
G 4,12
R R1 4,4 12,4 220
D LED1 12,4 12,12 vermelho
W 12,12 4,12
```
:::
````

| Bloco | O que faz |
|---|---|
| `executar` | código editável e executável; cerca `entrada` opcional (stdin). Com `erro`, o código **deve** falhar (para mostrar uma mensagem de erro) |
| `preveja` | o aluno escreve a saída antes de ver; cerca `saida` obrigatória |
| `quiz` | opções `- [ ]` / `- [x]` (várias corretas viram "marque todas") e explicação depois de `---` |
| `lacuna` | `[[resposta]]` no código vira um campo; alternativas com `\|`; cerca `saida` opcional |
| `erro-comum`, `nota` | caixas de destaque; o argumento é o título |
| `comparacao` | caixa "Comparando com X"; o argumento é a linguagem |
| `visualizar <id>` | uma visualização do registro (`src/visualizacao/registro.ts`) com o player completo |
| `passo-a-passo`, `fluxograma` | executa um programa em pseudocódigo passo a passo (linha atual, variáveis de cada chamada, saída); o fluxograma é gerado do código e tem o modo "Eu sigo o fluxo" (o aluno diz V/F antes de cada decisão) |
| `teste-de-mesa` | tabela para preencher, gerada da execução; conferir marca as células erradas |
| `tabela-verdade` | sem argumento: o aluno completa; `mostrar`: tabela pronta; `livre`: o aluno digita a expressão |
| `complexidade` | gráfico interativo das funções de crescimento (escala linear/log, n ajustável) e a tabela "quanto tempo isso dá?" |
| `teorema-mestre a b k` | calculadora do Teorema Mestre com os passos e a árvore de recursão desenhada |
| `medicao` | mede no navegador os algoritmos de `src/analise/medicao.ts` (busca-linear, busca-binaria, bubble, selection, insertion, merge, quick, heap) e compara com c·f(n) |
| `corrida [a b]` | corrida de ordenações (ids de `CORREDORES` em `src/visualizacao/registro.ts`) |
| `terminal` | terminal de Git com o grafo de commits e os arquivos ao lado; cerca `preparacao` opcional (comandos que montam o cenário, rodados escondidos). Na trilha de Git, ` ```git ` em `executar`/`preveja` roda o script como um `bash -e` |
| `riscv` | o simulador RISC-V com o código (cerca ` ```riscv `) e uma ` ```entrada ` opcional para as ecalls de leitura; pode ter laço infinito (programas de E/S) |
| `decodificador [instrução]` | decodificador de instruções: os 32 bits clicáveis, os campos e o formato |
| `karnaugh A B …` | mapa de Karnaugh de 2 a 4 variáveis; cerca ` ```funcao ` opcional (`m(…) + d(…)`) |
| `circuito` | editor de circuitos com a tabela-verdade; cerca ` ```circuito ` opcional com o circuito inicial |
| `fsm` | editor de máquina de estados; cerca ` ```fsm ` opcional |
| `bases [valor]`, `ieee754 [valor]`, `bytes [texto]` | conversores de bases (e complemento de dois), IEEE 754 e bytes/UTF-8/endianness |
| `datapath` | caminho de dados monociclo do programa (cerca ` ```riscv `), instrução por instrução, com os sinais e o valor de cada fio |
| `pipeline [opções]` | diagrama do pipeline do programa (cerca ` ```riscv `); opções `forwarding`/`sem-forwarding` e `parar`/`nao-tomado`/`1-bit`/`2-bits` |
| `cache [opções]` | simulador de cache com ` ```enderecos ` ou com os loads/stores de um ` ```riscv `; opções `tamanho=`, `bloco=`, `vias=` (ou `total`), `LRU`/`FIFO`, `write-back`/`write-through` |
| `desempenho cpu\|mix\|amdahl\|comparar` | calculadoras de tempo de CPU, CPI de uma mistura (cerca ` ```mix `), Amdahl (`fracao=`, `fator=`) e a comparação monociclo/multiciclo/pipeline de um ` ```riscv ` |
| `eletrico [escala=s] [pecas=R,V,LED…] [estatico]` | simulador de circuitos com a cerca ` ```circuito `: fios coloridos pela tensão, corrente animada, multímetro, ponta de prova e osciloscópio; `escala` = segundos simulados por segundo, `pecas` limita a paleta, `estatico` só desenha |
| `cores-resistor [faixas ou valor]` | código de cores: escolher as faixas ou digitar o valor |
| `protoboard` | protoboard clicável (mostra os furos ligados) |
| `led` | calculadora do resistor do LED |
| `arduino` | sketch editável (cerca ` ```arduino `) na placa simulada ao vivo; cercas opcionais ` ```componentes ` e ` ```roteiro ` (entradas automáticas sem o modo ao vivo) |
| `robo` | sketch do robô (cerca ` ```arduino `) rodado na arena da cerca ` ```arena `, com replay, objetivos e sensores |
| `pid` | `:::pid kp=60 ki=0 kd=0 base=150`: sliders dos ganhos e o gráfico do erro, recalculados na hora; cerca ` ```arena ` opcional (padrão: pista em onda) |
| `placa` | SystemVerilog editável (cerca ` ```verilog `, um arquivo ou um pacote) e "Rodar na placa", que abre o simulador DE0-CV embutido |

### Validação

```bash
npm test                     # schema e regras entre arquivos (rápido, sem executar nada)
npm run validar-conteudo     # roda TODAS as soluções e os blocos executar/preveja/lacuna
npm run validar-conteudo -- 03-condicionais   # só o que tiver esse trecho no caminho ou no id
```

O validador usa o pacote npm `pyodide` (mesma versão e mesmo *harness* do runner do navegador) para Python,
o pacote npm `@yowasp/clang` (mesma versão da URL do navegador e as mesmas flags) para C e C++ e,
para C#, o próprio runtime WebAssembly do site (`public/runtimes/csharp/`, gerado por `npm run build:csharp`)
num *worker thread* do Node; pseudocódigo roda no próprio interpretador; JavaScript e as verificações de DOM rodam no
Google Chrome ou no Edge já instalados (`playwright-core`, sem baixar navegador; `CHROME_CANAL=chrome|msedge` escolhe); Git roda no
mesmo motor do terminal (isomorphic-git com o sistema de arquivos em memória) e SQL no pacote npm `sql.js` (mesma versão do
navegador); RISC-V e lógica digital rodam nos mesmos módulos do site (`src/riscv`, `src/digital`); SystemVerilog roda no
simulador DE0-CV publicado, num iframe do Chrome/Edge (precisa de internet; `SIMULADOR_URL` troca o endereço), que também confere
o processador da placa (`src/de0/soc`) instrução por instrução contra a CPU do site (`validar-conteudo -- processador`). Ele falha
se uma solução não passar em todos os casos, se a saída de um `preveja` ou `lacuna` não bater, ou se um
`executar` der erro (ou não der, no caso de `executar erro`), se um bloco `visualizar`/`passo-a-passo`/
`teste-de-mesa`/`tabela-verdade` ou um exercício especial não montar (id inexistente, erro no programa, tabela
grande demais), e avisa quando o código inicial já passa em
todos os testes. Roda no CI a cada push.

## Licenças das bibliotecas

| Biblioteca | Uso | Licença |
|---|---|---|
| React, React DOM, React Router | interface | MIT |
| Vite, @vitejs/plugin-react, Vitest | build e testes | MIT |
| vite-plugin-pwa, Workbox | service worker | MIT |
| TypeScript | linguagem; autocomplete de JavaScript (camada 2, do jsDelivr) | Apache-2.0 |
| playwright-core | validador: JavaScript e testes de DOM no Chrome/Edge instalado | Apache-2.0 |
| Pyodide | runner de Python | MPL-2.0 (CPython: PSF) |
| @yowasp/clang (LLVM/Clang/LLD, wasi-libc, libc++) | runner de C/C++ (navegador e validador) | ISC (empacotamento); Apache-2.0 com exceção LLVM |
| @bjorn3/browser_wasi_shim | WASI para os programas em C/C++ | MIT ou Apache-2.0 |
| .NET runtime (WebAssembly) | runner de C# | MIT |
| CodeMirror 6, Lezer, @codemirror/legacy-modes, lang-javascript/html/css | editor e realce de código | MIT |
| Dexie | IndexedDB (progresso e submissões) | Apache-2.0 |
| sql.js (SQLite) | runner e correção de SQL | MIT (SQLite: domínio público) |
| isomorphic-git | Git do terminal simulado e da correção dos exercícios de Git | MIT |
| buffer | `Buffer` no navegador (exigido pelo isomorphic-git) | MIT |
| zod | schema do conteúdo | MIT |
| marked | Markdown da teoria e dos enunciados | MIT |
| Roslyn (Microsoft.CodeAnalysis.CSharp) | compilador de C# | MIT |
| Selawik (fonte, `public/fontes/selawik/`) | reserva da Segoe UI na interface | SIL OFL 1.1 |
| rvasm.js e rvdis.js do [simulador-de0-cv](https://github.com/joao-terra-png/simulador-de0-cv) (`src/riscv/vendor/`) | montador e desmontador RISC-V | MIT |
| [simulador-de0-cv](https://github.com/joao-terra-png/simulador-de0-cv) (iframe no modo embutido e links de projeto) | placa, síntese (Yosys) e correção do SystemVerilog | MIT |
| `DE0_CV.qsf` dos labs ([menotti/aoc](https://github.com/menotti/aoc), em `src/de0/`) | pinos da placa no .zip do lab | domínio público (Unlicense) |
| boolmin.js do "Guia LD e AOC1" (porte em `src/digital/booleana.ts`) | minimização de Quine-McCluskey | MIT |
| JetBrains Mono, Fira Code, Cascadia Code (`public/fontes/codigo/`, via Fontsource, só latin 400) | fontes do editor | SIL OFL 1.1 |

Ícones e papéis de parede (`public/icones/`, `public/fundos/`) foram gerados para este projeto a partir dos prompts em
[`docs/redesign/prompts-imagens.md`](docs/redesign/prompts-imagens.md). Os sons são sintetizados no navegador (`src/sons/`).
