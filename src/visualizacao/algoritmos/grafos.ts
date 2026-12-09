// Grafos: representações, BFS, DFS, ordenação topológica, componentes, Dijkstra, Bellman-Ford, Prim e Kruskal.
// A entrada é um grafo que o aluno desenha ou digita (EditorGrafo); a origem é sempre o vértice A (índice 0).
// Vizinhos em ordem alfabética, para o passo a passo ser previsível (os exercícios de estado dependem disso).
import type { Desenho, Destaque, EntradaDef, GrafoEntrada, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Grafos';
type DefGrafo = Extract<EntradaDef, { tipo: 'grafo' }>;

const POS6: Record<string, [number, number]> = { A: [60, 60], B: [200, 40], C: [340, 60], D: [60, 200], E: [200, 220], F: [340, 200], G: [200, 130] };
const NAO_DIRIGIDO: DefGrafo = { tipo: 'grafo', padrao: 'A-B A-D B-C B-E C-F D-E E-F G', posicoes: { ...POS6, G: [130, 130], H: [270, 130] } };
const COMPONENTES: DefGrafo = { tipo: 'grafo', padrao: 'A-B A-D B-D C-F E-G E-H G-H', posicoes: { A: [50, 50], B: [150, 40], D: [90, 140], C: [320, 40], F: [350, 140], E: [180, 220], G: [270, 190], H: [100, 230] } };
const DAG: DefGrafo = { tipo: 'grafo', dirigido: true, padrao: 'A-C B-C B-D C-E D-E D-F E-G F-G', posicoes: { A: [50, 50], B: [50, 200], C: [160, 60], D: [160, 200], E: [260, 120], F: [270, 220], G: [360, 140] } };
const PONDERADO: DefGrafo = { tipo: 'grafo', pesos: true, padrao: 'A-B:4 A-D:2 B-C:5 B-D:1 B-E:6 C-E:8 C-F:3 D-E:7 E-F:2', posicoes: POS6 };
const NEGATIVO: DefGrafo = {
  tipo: 'grafo', dirigido: true, pesos: true, pesoMin: -9, padrao: 'A-B:6 A-D:7 B-C:5 B-D:8 B-E:-4 C-B:-2 D-C:-3 D-E:9 E-A:2 E-C:7',
  posicoes: { A: [40, 130], B: [170, 40], C: [340, 40], D: [170, 220], E: [340, 220] },
};

const INF = Infinity;
const txt = (x: number) => (x === INF ? '∞' : String(x));

/** Vizinhos de cada vértice: [vizinho, peso, índice da aresta], em ordem alfabética. */
export function adjacencias(g: GrafoEntrada, dirigido: boolean): [number, number, number][][] {
  const adj: [number, number, number][][] = g.rotulos.map(() => []);
  g.arestas.forEach(([a, b, w], k) => {
    adj[a]!.push([b, w, k]);
    if (!dirigido) adj[b]!.push([a, w, k]);
  });
  for (const l of adj) l.sort((p, q) => p[0] - q[0]);
  return adj;
}

interface Marcas { v?: Record<number, Destaque>; a?: Record<number, Destaque>; notas?: (k: number) => string | undefined }

function desenhoDoGrafo(g: GrafoEntrada, def: DefGrafo, m: Marcas, titulo?: string): Desenho {
  return {
    tipo: 'grafo', ...(titulo ? { titulo } : {}), dirigido: !!def.dirigido, pesos: !!def.pesos,
    vertices: g.rotulos.map((r, k) => {
      const nota = m.notas?.(k);
      return { id: k, rotulo: r, x: g.pos[k]![0], y: g.pos[k]![1], ...(m.v?.[k] ? { destaque: m.v[k] } : {}), ...(nota !== undefined ? { nota } : {}) };
    }),
    arestas: g.arestas.map(([de, para, w], k) => ({ de, para, peso: w, ...(m.a?.[k] ? { destaque: m.a[k] } : {}) })),
  };
}

const vetorRotulado = (titulo: string, valores: (string | number)[], indices: string[], destaques: Record<number, Destaque> = {}): Desenho =>
  ({ tipo: 'vetor', modo: 'caixas', titulo, valores, indices, destaques });

const grafoDe = (e: { grafo?: GrafoEntrada }) => e.grafo ?? { rotulos: ['A'], pos: [[200, 130]], arestas: [] };

// ---------------------------------------------------------------- representações

export const representacoes: Visualizacao = {
  id: 'representacoes-grafo',
  grupo: GRUPO,
  titulo: 'Matriz e listas de adjacência',
  resumo: 'A mesma informação de dois jeitos: matriz n × n (O(n²) de memória, teste de aresta O(1)) e listas (O(n + m), percorrer vizinhos rápido).',
  entrada: NAO_DIRIGIDO,
  codigos: {
    pseudocodigo: `para cada aresta (u, v) faca            ⟦aresta⟧
   mat[u][v] <- 1                        ⟦matriz⟧
   mat[v][u] <- 1   // não dirigido      ⟦matriz⟧
   adj[u].insere(v)                      ⟦lista⟧
   adj[v].insere(u) // não dirigido      ⟦lista⟧
fimpara`,
    c: `for (int k = 0; k < m; k++) {           ⟦aresta⟧
    int u = de[k], v = para[k];
    mat[u][v] = mat[v][u] = 1;           ⟦matriz⟧
    adj[u][grau[u]++] = v;               ⟦lista⟧
    adj[v][grau[v]++] = u;               ⟦lista⟧
}`,
    python: `for u, v in arestas:                     ⟦aresta⟧
    mat[u][v] = mat[v][u] = 1            ⟦matriz⟧
    adj[u].append(v)                     ⟦lista⟧
    adj[v].append(u)                     ⟦lista⟧`,
    csharp: `foreach (var (u, v) in arestas)          ⟦aresta⟧
{
    mat[u, v] = mat[v, u] = 1;           ⟦matriz⟧
    adj[u].Add(v);                       ⟦lista⟧
    adj[v].Add(u);                       ⟦lista⟧
}`,
  },
  *passos(e) {
    const g = grafoDe(e), def = NAO_DIRIGIDO, n = g.rotulos.length;
    const mat = Array.from({ length: n }, () => Array(n).fill(0));
    const adj: number[][] = g.rotulos.map(() => []);
    const foto = (linha: string, explicacao: string, k: number | null, extra: Partial<Passo> = {}): Passo => {
      const [u, v] = k === null ? [-1, -1] : g.arestas[k]!;
      return {
        desenhos: [
          desenhoDoGrafo(g, def, { a: k === null ? {} : { [k]: 'atual' }, v: k === null ? {} : { [u]: 'atual', [v]: 'atual' } }),
          { tipo: 'tabela', titulo: 'Matriz de adjacência', colunas: g.rotulos, linhas: g.rotulos, celulas: mat.map((l) => l.map(String)), destaques: k === null ? [] : [{ l: u, c: v, d: 'ok' }, { l: v, c: u, d: 'ok' }] },
          { tipo: 'tabela', titulo: 'Listas de adjacência', colunas: ['vizinhos'], linhas: g.rotulos, celulas: adj.map((l) => [l.map((x) => g.rotulos[x]).join(' → ') || '/']), destaques: k === null ? [] : [{ l: u, c: 0, d: 'ok' }, { l: v, c: 0, d: 'ok' }] },
        ],
        linha, explicacao, contadores: { 'arestas lidas': k === null ? 0 : k + 1 }, ...extra,
      };
    };
    yield foto('aresta', `${n} vértices: matriz ${n} × ${n} zerada e ${n} listas vazias.`, null);
    for (const [k, [u, v]] of g.arestas.entries()) {
      mat[u]![v] = mat[v]![u] = 1;
      adj[u]!.push(v); adj[v]!.push(u);
      yield foto('matriz', `Aresta ${g.rotulos[u]}–${g.rotulos[v]}: marca as duas posições da matriz e põe cada um na lista do outro.`, k, { marco: `aresta ${k + 1}` });
    }
    yield foto('lista', `Matriz: ${n * n} posições, ${2 * g.arestas.length} com 1. Listas: ${2 * g.arestas.length} entradas no total.`, null);
  },
};

// ---------------------------------------------------------------- BFS

export const bfs: Visualizacao = {
  id: 'bfs',
  grupo: GRUPO,
  titulo: 'Busca em largura (BFS)',
  resumo: 'Visita por camadas usando uma fila: primeiro os vizinhos de A, depois os vizinhos deles… dá a menor distância em arestas.',
  entrada: NAO_DIRIGIDO,
  codigos: {
    pseudocodigo: `dist[todos] <- -1; dist[A] <- 0          ⟦inicio⟧
enfileira(A)                              ⟦inicio⟧
enquanto fila nao vazia faca              ⟦laco⟧
   u <- desenfileira()                    ⟦tira⟧
   para cada vizinho v de u faca          ⟦vizinho⟧
      se dist[v] = -1 entao               ⟦vizinho⟧
         dist[v] <- dist[u] + 1           ⟦descobre⟧
         enfileira(v)                     ⟦descobre⟧
      fimse
   fimpara
fimenquanto                               ⟦fim⟧`,
    c: `for (int i = 0; i < n; i++) dist[i] = -1;
dist[0] = 0;                              ⟦inicio⟧
fila[fim++] = 0;                          ⟦inicio⟧
while (ini < fim) {                       ⟦laco⟧
    int u = fila[ini++];                  ⟦tira⟧
    for (int k = 0; k < grau[u]; k++) {   ⟦vizinho⟧
        int v = adj[u][k];
        if (dist[v] == -1) {              ⟦vizinho⟧
            dist[v] = dist[u] + 1;        ⟦descobre⟧
            fila[fim++] = v;              ⟦descobre⟧
        }
    }
}                                         ⟦fim⟧`,
    python: `dist = [-1] * n
dist[0] = 0                               ⟦inicio⟧
fila = deque([0])                         ⟦inicio⟧
while fila:                               ⟦laco⟧
    u = fila.popleft()                    ⟦tira⟧
    for v in adj[u]:                      ⟦vizinho⟧
        if dist[v] == -1:                 ⟦vizinho⟧
            dist[v] = dist[u] + 1         ⟦descobre⟧
            fila.append(v)                ⟦descobre,fim⟧`,
    csharp: `var dist = Enumerable.Repeat(-1, n).ToArray();
dist[0] = 0;                              ⟦inicio⟧
var fila = new Queue<int>([0]);           ⟦inicio⟧
while (fila.Count > 0)                    ⟦laco⟧
{
    int u = fila.Dequeue();               ⟦tira⟧
    foreach (int v in adj[u])             ⟦vizinho⟧
        if (dist[v] == -1)                ⟦vizinho⟧
        {
            dist[v] = dist[u] + 1;        ⟦descobre⟧
            fila.Enqueue(v);              ⟦descobre⟧
        }
}                                         ⟦fim⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = NAO_DIRIGIDO, n = g.rotulos.length;
    const adj = adjacencias(g, false);
    const dist = Array(n).fill(-1);
    const ordem: string[] = [];
    const fila: number[] = [];
    const arvore: Record<number, Destaque> = {};
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, a: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, { v: { ...Object.fromEntries(ordem.map((r) => [g.rotulos.indexOf(r), 'ok' as Destaque])), ...v }, a: { ...arvore, ...a }, notas: (k) => (dist[k] >= 0 ? String(dist[k]) : undefined) }, 'Grafo (o número em cima é a distância a A)'),
        { tipo: 'vetor', modo: 'caixas', titulo: 'Ordem de visita', valores: [...ordem] },
        { tipo: 'fila', titulo: 'Fila', itens: fila.map((x) => g.rotulos[x]!) },
      ],
      linha, explicacao, variaveis: { dist: `[${dist.map((d, k) => `${g.rotulos[k]}:${d < 0 ? '-' : d}`).join(' ')}]` }, ...extra,
    });
    dist[0] = 0;
    fila.push(0);
    yield foto('inicio', `Começa em A (distância 0) e põe A na fila.`, { 0: 'atual' });
    while (fila.length) {
      const u = fila.shift()!;
      ordem.push(g.rotulos[u]!);
      yield foto('tira', `Tira ${g.rotulos[u]} da fila e visita.`, { [u]: 'atual' }, {}, { marco: `visita ${ordem.length}` });
      for (const [v, , k] of adj[u]!) {
        if (dist[v] >= 0) { yield foto('vizinho', `${g.rotulos[v]} já foi descoberto: ignora.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'comparando' }); continue; }
        dist[v] = dist[u] + 1;
        fila.push(v);
        arvore[k] = 'ok';
        yield foto('descobre', `${g.rotulos[v]} é novo: distância ${dist[v]} e entra no fim da fila.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'atual' });
      }
    }
    const nao = g.rotulos.filter((_, k) => dist[k] < 0);
    yield foto('fim', `Fila vazia: fim. Ordem: ${ordem.join(' ')}.${nao.length ? ` ${nao.join(', ')} não ${nao.length > 1 ? 'são alcançáveis' : 'é alcançável'} a partir de A.` : ''}`);
  },
};

// ---------------------------------------------------------------- DFS

export const dfs: Visualizacao = {
  id: 'dfs',
  grupo: GRUPO,
  titulo: 'Busca em profundidade (DFS)',
  resumo: 'Vai o mais fundo possível antes de voltar (recursão ou pilha). Anota o tempo de descoberta e de término de cada vértice.',
  entrada: NAO_DIRIGIDO,
  codigos: {
    pseudocodigo: `procedimento dfs(u)                       ⟦chama⟧
inicio
   visitado[u] <- verdadeiro              ⟦chama⟧
   para cada vizinho v de u faca          ⟦vizinho⟧
      se nao visitado[v] entao            ⟦vizinho⟧
         dfs(v)                           ⟦desce⟧
      fimse
   fimpara
fimprocedimento                           ⟦termina⟧
// programa: dfs(A); depois dfs em cada vértice ainda não visitado   ⟦reinicia⟧`,
    c: `void dfs(int u) {                         ⟦chama⟧
    visitado[u] = 1;                      ⟦chama⟧
    for (int k = 0; k < grau[u]; k++) {   ⟦vizinho⟧
        int v = adj[u][k];
        if (!visitado[v])                 ⟦vizinho⟧
            dfs(v);                       ⟦desce⟧
    }
}                                         ⟦termina⟧
/* main: for (u = 0; u < n; u++) if (!visitado[u]) dfs(u); */   ⟦reinicia⟧`,
    python: `def dfs(u):                               ⟦chama⟧
    visitado[u] = True                    ⟦chama⟧
    for v in adj[u]:                      ⟦vizinho⟧
        if not visitado[v]:               ⟦vizinho⟧
            dfs(v)                        ⟦desce,termina⟧

for u in range(n):                        ⟦reinicia⟧
    if not visitado[u]:
        dfs(u)`,
    csharp: `static void Dfs(int u)                    ⟦chama⟧
{
    visitado[u] = true;                   ⟦chama⟧
    foreach (int v in adj[u])             ⟦vizinho⟧
        if (!visitado[v])                 ⟦vizinho⟧
            Dfs(v);                       ⟦desce⟧
}                                         ⟦termina⟧
// for (int u = 0; u < n; u++) if (!visitado[u]) Dfs(u);   ⟦reinicia⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = NAO_DIRIGIDO, n = g.rotulos.length;
    const adj = adjacencias(g, false);
    const d = Array(n).fill(0), f = Array(n).fill(0);
    const ordem: string[] = [];
    const pilha: string[] = [];
    const arvore: Record<number, Destaque> = {};
    let tempo = 0;
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, a: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, {
          v: { ...Object.fromEntries(g.rotulos.flatMap((_, k) => (f[k] ? [[k, 'ok' as Destaque]] : d[k] ? [[k, 'comparando' as Destaque]] : []))), ...v },
          a: { ...arvore, ...a }, notas: (k) => (d[k] ? `${d[k]}/${f[k] || '?'}` : undefined),
        }, 'Grafo (descoberta/término)'),
        { tipo: 'vetor', modo: 'caixas', titulo: 'Ordem de descoberta', valores: [...ordem] },
        { tipo: 'pilha', titulo: 'Pilha de chamadas', itens: [...pilha], destaque: 'atual' },
      ],
      linha, explicacao, variaveis: { tempo }, ...extra,
    });
    function* visita(u: number): Generator<Passo, void> {
      d[u] = ++tempo;
      ordem.push(g.rotulos[u]!);
      pilha.push(`dfs(${g.rotulos[u]})`);
      yield foto('chama', `dfs(${g.rotulos[u]}): descoberto no tempo ${tempo}.`, { [u]: 'atual' }, {}, { marco: `visita ${ordem.length}` });
      for (const [v, , k] of adj[u]!) {
        if (d[v]) { yield foto('vizinho', `${g.rotulos[v]} já foi visitado: não desce.`, { [u]: 'atual' }, { [k]: 'comparando' }); continue; }
        arvore[k] = 'ok';
        yield foto('desce', `${g.rotulos[v]} é novo: desce por ${g.rotulos[u]}–${g.rotulos[v]} (${g.rotulos[u]} espera na pilha).`, { [u]: 'atual' }, { [k]: 'atual' });
        yield* visita(v);
      }
      f[u] = ++tempo;
      pilha.pop();
      yield foto('termina', `Todos os vizinhos de ${g.rotulos[u]} foram vistos: termina no tempo ${tempo} e volta.`, { [u]: 'ok' });
    }
    for (let u = 0; u < n; u++) {
      if (d[u]) continue;
      if (u > 0) yield foto('reinicia', `${g.rotulos[u]} não foi alcançado: começa outra busca a partir dele.`, { [u]: 'atual' });
      yield* visita(u);
    }
    yield foto('termina', `Fim. Ordem de descoberta: ${ordem.join(' ')}.`);
  },
};

// ---------------------------------------------------------------- ordenação topológica (Kahn)

export const topologica: Visualizacao = {
  id: 'topologica',
  grupo: GRUPO,
  titulo: 'Ordenação topológica (Kahn)',
  resumo: 'Num grafo dirigido sem ciclos, repete: tira um vértice sem arestas chegando e apaga as arestas que saem dele.',
  entrada: DAG,
  codigos: {
    pseudocodigo: `calcula grau[v] = arestas que chegam em v       ⟦grau⟧
enfileira todos com grau 0                       ⟦grau⟧
enquanto fila nao vazia faca                     ⟦laco⟧
   u <- desenfileira(); ordem.insere(u)          ⟦tira⟧
   para cada aresta u -> v faca                  ⟦apaga⟧
      grau[v] <- grau[v] - 1                     ⟦apaga⟧
      se grau[v] = 0 entao enfileira(v)          ⟦entra⟧
   fimpara
fimenquanto
se ordem tem menos de n vértices: há ciclo       ⟦fim⟧`,
    c: `for (int k = 0; k < m; k++) grau[para[k]]++;     ⟦grau⟧
for (int v = 0; v < n; v++) if (grau[v] == 0) fila[fim++] = v;   ⟦grau⟧
while (ini < fim) {                              ⟦laco⟧
    int u = fila[ini++];                         ⟦tira⟧
    ordem[t++] = u;
    for (int k = 0; k < sai[u]; k++) {           ⟦apaga⟧
        int v = adj[u][k];
        if (--grau[v] == 0) fila[fim++] = v;     ⟦apaga,entra⟧
    }
}
if (t < n) printf("ciclo\\n");                   ⟦fim⟧`,
    python: `grau = [0] * n
for u, v in arestas: grau[v] += 1                 ⟦grau⟧
fila = deque(v for v in range(n) if grau[v] == 0)   ⟦grau⟧
while fila:                                      ⟦laco⟧
    u = fila.popleft()                           ⟦tira⟧
    ordem.append(u)
    for v in adj[u]:                             ⟦apaga⟧
        grau[v] -= 1                             ⟦apaga⟧
        if grau[v] == 0:
            fila.append(v)                       ⟦entra⟧
if len(ordem) < n: print("ciclo")                ⟦fim⟧`,
    csharp: `foreach (var (u, v) in arestas) grau[v]++;      ⟦grau⟧
var fila = new Queue<int>(Enumerable.Range(0, n).Where(v => grau[v] == 0));   ⟦grau⟧
while (fila.Count > 0)                           ⟦laco⟧
{
    int u = fila.Dequeue();                      ⟦tira⟧
    ordem.Add(u);
    foreach (int v in adj[u])                    ⟦apaga⟧
        if (--grau[v] == 0) fila.Enqueue(v);     ⟦apaga,entra⟧
}
if (ordem.Count < n) Console.WriteLine("ciclo"); ⟦fim⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = DAG, n = g.rotulos.length;
    const adj = adjacencias(g, true);
    const grau = Array(n).fill(0);
    for (const [, b] of g.arestas) grau[b]++;
    const fila: number[] = [];
    const ordem: number[] = [];
    const apagadas: Record<number, Destaque> = {};
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, a: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, { v: { ...Object.fromEntries(ordem.map((x) => [x, 'ok' as Destaque])), ...v }, a: { ...apagadas, ...a }, notas: (k) => (ordem.includes(k) ? undefined : `grau ${grau[k]}`) }, 'Grafo dirigido (grau = arestas que ainda chegam)'),
        { tipo: 'vetor', modo: 'caixas', titulo: 'Ordem topológica', valores: ordem.map((x) => g.rotulos[x]!) },
        { tipo: 'fila', titulo: 'Fila (grau 0)', itens: fila.map((x) => g.rotulos[x]!) },
      ],
      linha, explicacao, ...extra,
    });
    for (let k = 0; k < n; k++) if (grau[k] === 0) fila.push(k);
    yield foto('grau', `Graus de entrada calculados. Sem nada chegando: ${fila.map((x) => g.rotulos[x]).join(', ') || 'ninguém (há ciclo)'}.`, Object.fromEntries(fila.map((x) => [x, 'atual' as Destaque])));
    while (fila.length) {
      const u = fila.shift()!;
      ordem.push(u);
      yield foto('tira', `${g.rotulos[u]} não depende de ninguém que falta: entra na ordem.`, { [u]: 'atual' }, {}, { marco: `saída ${ordem.length}` });
      for (const [v, , k] of adj[u]!) {
        grau[v]--;
        apagadas[k] = 'apagado';
        if (grau[v] === 0) {
          fila.push(v);
          yield foto('entra', `Apaga ${g.rotulos[u]} → ${g.rotulos[v]}: ${g.rotulos[v]} fica com grau 0 e entra na fila.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'trocando' });
        } else yield foto('apaga', `Apaga ${g.rotulos[u]} → ${g.rotulos[v]}: ${g.rotulos[v]} ainda tem grau ${grau[v]}.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'trocando' });
      }
    }
    yield foto('fim', ordem.length === n ? `Ordem topológica: ${ordem.map((x) => g.rotulos[x]).join(' ')}.` : `Sobraram vértices com arestas chegando: o grafo tem ciclo e não há ordem topológica.`);
  },
};

// ---------------------------------------------------------------- componentes conexos

export const componentes: Visualizacao = {
  id: 'componentes',
  grupo: GRUPO,
  titulo: 'Componentes conexos',
  resumo: 'Uma busca (aqui, BFS) a partir de cada vértice ainda sem componente marca tudo o que ele alcança.',
  entrada: COMPONENTES,
  codigos: {
    pseudocodigo: `c <- 0                                     ⟦inicio⟧
para u de A ate o último faca              ⟦laco⟧
   se comp[u] = 0 entao                    ⟦laco⟧
      c <- c + 1                           ⟦novo⟧
      BFS a partir de u, marcando comp = c ⟦marca⟧
   fimse
fimpara                                    ⟦fim⟧`,
    c: `int c = 0;                                 ⟦inicio⟧
for (int u = 0; u < n; u++)                ⟦laco⟧
    if (comp[u] == 0) {                    ⟦laco⟧
        c++;                               ⟦novo⟧
        bfs_marca(u, c);                   ⟦marca⟧
    }                                      ⟦fim⟧`,
    python: `c = 0                                      ⟦inicio⟧
for u in range(n):                         ⟦laco⟧
    if comp[u] == 0:                       ⟦laco⟧
        c += 1                             ⟦novo⟧
        bfs_marca(u, c)                    ⟦marca,fim⟧`,
    csharp: `int c = 0;                                 ⟦inicio⟧
for (int u = 0; u < n; u++)                ⟦laco⟧
    if (comp[u] == 0)                      ⟦laco⟧
    {
        c++;                               ⟦novo⟧
        BfsMarca(u, c);                    ⟦marca⟧
    }                                      ⟦fim⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = COMPONENTES, n = g.rotulos.length;
    const adj = adjacencias(g, false);
    const comp = Array(n).fill(0);
    let c = 0;
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, { v, a: Object.fromEntries(g.arestas.flatMap(([a], k) => (comp[a] ? [[k, 'ok' as Destaque]] : []))), notas: (k) => (comp[k] ? `c${comp[k]}` : undefined) }, 'Grafo (cN = número do componente)'),
        vetorRotulado('comp[]', comp.map(String), g.rotulos),
      ],
      linha, explicacao, variaveis: { 'componentes': c }, ...extra,
    });
    yield foto('inicio', 'Nenhum vértice tem componente ainda (comp = 0).');
    for (let u = 0; u < n; u++) {
      if (comp[u]) { yield foto('laco', `${g.rotulos[u]} já está no componente ${comp[u]}.`, { [u]: 'comparando' }); continue; }
      c++;
      yield foto('novo', `${g.rotulos[u]} ainda não tem componente: começa o componente ${c}.`, { [u]: 'atual' });
      const fila = [u];
      comp[u] = c;
      const membros = [u];
      while (fila.length) {
        const x = fila.shift()!;
        for (const [y] of adj[x]!) if (!comp[y]) { comp[y] = c; fila.push(y); membros.push(y); }
      }
      yield foto('marca', `A BFS a partir de ${g.rotulos[u]} alcança ${membros.map((x) => g.rotulos[x]).sort().join(', ')}: todos no componente ${c}.`, Object.fromEntries(membros.map((x) => [x, 'ok' as Destaque])), { marco: `componente ${c}` });
    }
    yield foto('fim', `${c} componente${c > 1 ? 's' : ''}.`);
  },
};

// ---------------------------------------------------------------- Dijkstra

export const dijkstra: Visualizacao = {
  id: 'dijkstra',
  grupo: GRUPO,
  titulo: 'Dijkstra (caminhos mínimos)',
  resumo: 'Pesos não negativos: finaliza sempre o vértice de menor distância provisória e relaxa as arestas que saem dele.',
  entrada: PONDERADO,
  codigos: {
    pseudocodigo: `dist[todos] <- ∞; dist[A] <- 0                ⟦inicio⟧
repita n vezes
   u <- não finalizado de menor dist           ⟦escolhe⟧
   finalizado[u] <- verdadeiro                 ⟦escolhe⟧
   para cada aresta u - v de peso w faca       ⟦relaxa⟧
      se dist[u] + w < dist[v] entao           ⟦relaxa⟧
         dist[v] <- dist[u] + w                ⟦melhora⟧
         ant[v] <- u                           ⟦melhora⟧
fimrepita                                      ⟦fim⟧
// com um heap (fila de prioridade): O((n + m) log n)`,
    c: `for (int i = 0; i < n; i++) dist[i] = INF;
dist[0] = 0;                                   ⟦inicio⟧
for (int it = 0; it < n; it++) {
    int u = -1;
    for (int i = 0; i < n; i++)                ⟦escolhe⟧
        if (!fin[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (dist[u] == INF) break;
    fin[u] = 1;                                ⟦escolhe⟧
    for (int k = 0; k < grau[u]; k++) {        ⟦relaxa⟧
        int v = adj[u][k], w = peso[u][k];
        if (dist[u] + w < dist[v]) {           ⟦relaxa⟧
            dist[v] = dist[u] + w;             ⟦melhora⟧
            ant[v] = u;                        ⟦melhora⟧
        }
    }
}                                              ⟦fim⟧`,
    python: `dist = [INF] * n
dist[0] = 0                                    ⟦inicio⟧
heap = [(0, 0)]
while heap:
    d, u = heappop(heap)                       ⟦escolhe⟧
    if d > dist[u]:
        continue          # entrada velha       ⟦escolhe⟧
    for v, w in adj[u]:                        ⟦relaxa⟧
        if d + w < dist[v]:                    ⟦relaxa⟧
            dist[v] = d + w                    ⟦melhora⟧
            ant[v] = u
            heappush(heap, (dist[v], v))       ⟦melhora,fim⟧`,
    csharp: `var dist = Enumerable.Repeat(int.MaxValue, n).ToArray();
dist[0] = 0;                                   ⟦inicio⟧
var pq = new PriorityQueue<int, int>();
pq.Enqueue(0, 0);
while (pq.TryDequeue(out int u, out int d))    ⟦escolhe⟧
{
    if (d > dist[u]) continue;                 ⟦escolhe⟧
    foreach (var (v, w) in adj[u])             ⟦relaxa⟧
        if (d + w < dist[v])                   ⟦relaxa⟧
        {
            dist[v] = d + w;                   ⟦melhora⟧
            ant[v] = u;
            pq.Enqueue(v, dist[v]);            ⟦melhora⟧
        }
}                                              ⟦fim⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = PONDERADO, n = g.rotulos.length;
    const adj = adjacencias(g, false);
    const dist = Array(n).fill(INF);
    const ant: (number | null)[] = Array(n).fill(null);
    const antAresta: (number | null)[] = Array(n).fill(null);
    const fin = Array(n).fill(false);
    let finalizados = 0, relaxacoes = 0;
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, a: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, {
          v: { ...Object.fromEntries(fin.flatMap((x, k) => (x ? [[k, 'ok' as Destaque]] : []))), ...v },
          a: { ...Object.fromEntries(antAresta.flatMap((k) => (k === null ? [] : [[k, 'ok' as Destaque]]))), ...a }, notas: (k) => txt(dist[k]),
        }, 'Grafo (em cima: distância provisória a A; verde: finalizado)'),
        vetorRotulado('dist[]', dist.map(txt), g.rotulos, v),
      ],
      linha, explicacao, contadores: { 'relaxamentos que melhoraram': relaxacoes }, ...extra,
    });
    dist[0] = 0;
    yield foto('inicio', 'dist[A] = 0 e todo o resto ∞.', { 0: 'atual' });
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!fin[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] === INF) break;
      fin[u] = true;
      finalizados++;
      yield foto('escolhe', `O não finalizado de menor distância é ${g.rotulos[u]} (${dist[u]}): essa distância não melhora mais, finaliza.`, { [u]: 'atual' }, {}, { marco: `finaliza ${finalizados}` });
      for (const [v, w, k] of adj[u]!) {
        if (fin[v]) continue;
        const nova = dist[u] + w;
        if (nova < dist[v]) {
          const velha = dist[v];
          dist[v] = nova; ant[v] = u; antAresta[v] = k;
          relaxacoes++;
          yield foto('melhora', `Por ${g.rotulos[u]}: ${dist[u]} + ${w} = ${nova} < ${txt(velha)}. dist[${g.rotulos[v]}] = ${nova}.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'atual' });
        } else yield foto('relaxa', `Por ${g.rotulos[u]}: ${dist[u]} + ${w} = ${nova}, não melhora ${txt(dist[v])}.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'comparando' });
      }
    }
    const caminho = (v: number): string => (ant[v] === null ? g.rotulos[v]! : `${caminho(ant[v]!)} → ${g.rotulos[v]}`);
    yield foto('fim', `Fim. ${g.rotulos.slice(1).map((r, k) => `${r}: ${dist[k + 1] === INF ? 'inalcançável' : `${dist[k + 1]} (${caminho(k + 1)})`}`).join('; ')}.`);
  },
};

// ---------------------------------------------------------------- Bellman-Ford

export const bellmanFord: Visualizacao = {
  id: 'bellman-ford',
  grupo: GRUPO,
  titulo: 'Bellman-Ford (pesos negativos)',
  resumo: 'Relaxa todas as arestas n − 1 vezes; se uma n-ésima rodada ainda melhora alguma distância, há ciclo negativo. O(n·m).',
  entrada: NEGATIVO,
  codigos: {
    pseudocodigo: `dist[todos] <- ∞; dist[A] <- 0              ⟦inicio⟧
para rodada de 1 ate n - 1 faca              ⟦rodada⟧
   para cada aresta u -> v de peso w faca    ⟦relaxa⟧
      se dist[u] + w < dist[v] entao         ⟦relaxa⟧
         dist[v] <- dist[u] + w              ⟦melhora⟧
fimpara
para cada aresta u -> v de peso w faca       ⟦ciclo⟧
   se dist[u] + w < dist[v] entao: ciclo negativo   ⟦ciclo⟧`,
    c: `for (int i = 0; i < n; i++) dist[i] = INF;
dist[0] = 0;                                 ⟦inicio⟧
for (int r = 1; r < n; r++)                  ⟦rodada⟧
    for (int k = 0; k < m; k++)              ⟦relaxa⟧
        if (dist[de[k]] != INF && dist[de[k]] + w[k] < dist[para[k]])   ⟦relaxa⟧
            dist[para[k]] = dist[de[k]] + w[k];                         ⟦melhora⟧
for (int k = 0; k < m; k++)                  ⟦ciclo⟧
    if (dist[de[k]] != INF && dist[de[k]] + w[k] < dist[para[k]]) ciclo = 1;   ⟦ciclo⟧`,
    python: `dist = [INF] * n
dist[0] = 0                                  ⟦inicio⟧
for rodada in range(n - 1):                  ⟦rodada⟧
    for u, v, w in arestas:                  ⟦relaxa⟧
        if dist[u] + w < dist[v]:            ⟦relaxa⟧
            dist[v] = dist[u] + w            ⟦melhora⟧
ciclo = any(dist[u] + w < dist[v] for u, v, w in arestas)   ⟦ciclo⟧`,
    csharp: `var dist = Enumerable.Repeat(INF, n).ToArray();
dist[0] = 0;                                 ⟦inicio⟧
for (int r = 1; r < n; r++)                  ⟦rodada⟧
    foreach (var (u, v, w) in arestas)       ⟦relaxa⟧
        if (dist[u] != INF && dist[u] + w < dist[v])   ⟦relaxa⟧
            dist[v] = dist[u] + w;           ⟦melhora⟧
bool ciclo = arestas.Any(a => dist[a.u] != INF && dist[a.u] + a.w < dist[a.v]);   ⟦ciclo⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = NEGATIVO, n = g.rotulos.length;
    const dist = Array(n).fill(INF);
    let melhorias = 0;
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, a: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [desenhoDoGrafo(g, def, { v, a, notas: (k) => txt(dist[k]) }, 'Grafo dirigido (em cima: distância a A)'), vetorRotulado('dist[]', dist.map(txt), g.rotulos, v)],
      linha, explicacao, contadores: { melhorias }, ...extra,
    });
    dist[0] = 0;
    yield foto('inicio', 'dist[A] = 0 e todo o resto ∞. Ordem das arestas: a da entrada.', { 0: 'atual' });
    for (let r = 1; r < n; r++) {
      let mudou = false;
      yield foto('rodada', `Rodada ${r} de ${n - 1}: relaxa todas as ${g.arestas.length} arestas.`);
      for (const [k, [u, v, w]] of g.arestas.entries()) {
        if (dist[u] === INF) continue;
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          melhorias++;
          mudou = true;
          yield foto('melhora', `${g.rotulos[u]} → ${g.rotulos[v]} (${w}): ${dist[u]} + ${w} = ${dist[v]} melhora.`, { [u]: 'atual', [v]: 'ok' }, { [k]: 'atual' });
        }
      }
      yield foto('rodada', `Fim da rodada ${r}${mudou ? '' : ': nada mudou, então nada mais vai mudar (pode parar cedo)'}.`, {}, {}, { marco: `rodada ${r}` });
      if (!mudou) break;
    }
    const k = g.arestas.findIndex(([u, v, w]) => dist[u] !== INF && dist[u] + w < dist[v]);
    if (k >= 0) yield foto('ciclo', `A aresta ${g.rotulos[g.arestas[k]![0]]} → ${g.rotulos[g.arestas[k]![1]]} ainda melhora depois de n − 1 rodadas: há um ciclo de peso negativo alcançável, e as distâncias não existem.`, {}, { [k]: 'trocando' }, { variaveis: { ciclo: 'sim' } });
    else yield foto('ciclo', `Rodada de checagem: nenhuma aresta melhora, não há ciclo negativo. dist = ${dist.map(txt).join(' ')}.`, {}, {}, { variaveis: { ciclo: 'não' } });
  },
};

// ---------------------------------------------------------------- Prim

export const prim: Visualizacao = {
  id: 'prim',
  grupo: GRUPO,
  titulo: 'Prim (árvore geradora mínima)',
  resumo: 'Cresce uma árvore a partir de A: a cada passo entra o vértice de fora ligado à árvore pela aresta mais leve.',
  entrada: PONDERADO,
  codigos: {
    pseudocodigo: `chave[todos] <- ∞; chave[A] <- 0             ⟦inicio⟧
repita n vezes
   u <- fora da árvore de menor chave          ⟦escolhe⟧
   coloca u na árvore (pela aresta ant[u])     ⟦escolhe⟧
   para cada aresta u - v de peso w faca       ⟦atualiza⟧
      se v fora da árvore e w < chave[v] entao ⟦atualiza⟧
         chave[v] <- w; ant[v] <- u            ⟦melhora⟧
fimrepita                                      ⟦fim⟧`,
    c: `for (int i = 0; i < n; i++) chave[i] = INF;
chave[0] = 0;                                  ⟦inicio⟧
for (int it = 0; it < n; it++) {
    int u = -1;
    for (int i = 0; i < n; i++)                ⟦escolhe⟧
        if (!dentro[i] && (u < 0 || chave[i] < chave[u])) u = i;
    dentro[u] = 1;                             ⟦escolhe⟧
    total += chave[u];
    for (int k = 0; k < grau[u]; k++) {        ⟦atualiza⟧
        int v = adj[u][k], w = peso[u][k];
        if (!dentro[v] && w < chave[v]) {      ⟦atualiza⟧
            chave[v] = w;                      ⟦melhora⟧
            ant[v] = u;                        ⟦melhora⟧
        }
    }
}                                              ⟦fim⟧`,
    python: `chave = [INF] * n
chave[0] = 0                                   ⟦inicio⟧
for _ in range(n):
    u = min((i for i in range(n) if not dentro[i]), key=lambda i: chave[i])   ⟦escolhe⟧
    dentro[u] = True                           ⟦escolhe⟧
    total += chave[u]
    for v, w in adj[u]:                        ⟦atualiza⟧
        if not dentro[v] and w < chave[v]:     ⟦atualiza⟧
            chave[v] = w                       ⟦melhora⟧
            ant[v] = u                         ⟦melhora,fim⟧`,
    csharp: `var chave = Enumerable.Repeat(INF, n).ToArray();
chave[0] = 0;                                  ⟦inicio⟧
for (int it = 0; it < n; it++)
{
    int u = Enumerable.Range(0, n).Where(i => !dentro[i]).MinBy(i => chave[i]);   ⟦escolhe⟧
    dentro[u] = true;                          ⟦escolhe⟧
    total += chave[u];
    foreach (var (v, w) in adj[u])             ⟦atualiza⟧
        if (!dentro[v] && w < chave[v])        ⟦atualiza⟧
        {
            chave[v] = w;                      ⟦melhora⟧
            ant[v] = u;                        ⟦melhora⟧
        }
}                                              ⟦fim⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = PONDERADO, n = g.rotulos.length;
    const adj = adjacencias(g, false);
    const chave = Array(n).fill(INF);
    const antAresta: (number | null)[] = Array(n).fill(null);
    const dentro = Array(n).fill(false);
    let total = 0, entraram = 0;
    const foto = (linha: string, explicacao: string, v: Record<number, Destaque> = {}, a: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, {
          v: { ...Object.fromEntries(dentro.flatMap((x, k) => (x ? [[k, 'ok' as Destaque]] : []))), ...v },
          a: { ...Object.fromEntries(antAresta.flatMap((k, i) => (k !== null && dentro[i] ? [[k, 'ok' as Destaque]] : k !== null ? [[k, 'comparando' as Destaque]] : []))), ...a },
          notas: (k) => (dentro[k] ? undefined : txt(chave[k])),
        }, 'Grafo (verde: na árvore; em cima: aresta mais leve até a árvore)'),
        vetorRotulado('chave[]', chave.map(txt), g.rotulos, v),
      ],
      linha, explicacao, variaveis: { 'peso total': total }, ...extra,
    });
    chave[0] = 0;
    yield foto('inicio', 'A árvore começa por A (chave 0).', { 0: 'atual' });
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!dentro[i] && (u < 0 || chave[i] < chave[u])) u = i;
      if (u < 0 || chave[u] === INF) break;
      dentro[u] = true;
      total += chave[u];
      entraram++;
      yield foto('escolhe', u === 0 ? 'A entra na árvore.' : `${g.rotulos[u]} entra pela aresta mais leve até a árvore (peso ${chave[u]}). Total: ${total}.`, { [u]: 'atual' }, antAresta[u] !== null ? { [antAresta[u]!]: 'atual' } : {}, { marco: `entra ${entraram}` });
      for (const [v, w, k] of adj[u]!) {
        if (dentro[v]) continue;
        if (w < chave[v]) {
          chave[v] = w; antAresta[v] = k;
          yield foto('melhora', `${g.rotulos[u]}–${g.rotulos[v]} pesa ${w}: é a melhor ligação de ${g.rotulos[v]} com a árvore até agora.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'atual' });
        } else yield foto('atualiza', `${g.rotulos[u]}–${g.rotulos[v]} pesa ${w}, não é melhor que ${chave[v]}.`, { [u]: 'atual', [v]: 'comparando' }, { [k]: 'trocando' });
      }
    }
    const fora = g.rotulos.filter((_, k) => !dentro[k]);
    yield foto('fim', `Árvore geradora mínima com peso ${total}.${fora.length ? ` ${fora.join(', ')} ficaram de fora (o grafo não é conexo).` : ''}`);
  },
};

// ---------------------------------------------------------------- Kruskal

export const kruskal: Visualizacao = {
  id: 'kruskal',
  grupo: GRUPO,
  titulo: 'Kruskal (árvore geradora mínima)',
  resumo: 'Ordena as arestas pelo peso e aceita cada uma que não forme ciclo (union-find diz se as pontas já estão ligadas).',
  entrada: PONDERADO,
  codigos: {
    pseudocodigo: `ordena as arestas por peso                   ⟦ordena⟧
para cada aresta (u, v, w) nessa ordem faca  ⟦laco⟧
   se acha(u) <> acha(v) entao               ⟦testa⟧
      aceita a aresta; une(u, v)             ⟦aceita⟧
   senao
      descarta (formaria ciclo)              ⟦descarta⟧
   fimse
fimpara                                      ⟦fim⟧`,
    c: `qsort(arestas, m, sizeof(Aresta), por_peso);   ⟦ordena⟧
for (int k = 0; k < m; k++) {                  ⟦laco⟧
    int a = acha(arestas[k].u), b = acha(arestas[k].v);
    if (a != b) {                              ⟦testa⟧
        pai[a] = b;                            ⟦aceita⟧
        total += arestas[k].w;                 ⟦aceita⟧
    }                                          ⟦descarta⟧
}                                              ⟦fim⟧`,
    python: `arestas.sort(key=lambda a: a[2])               ⟦ordena⟧
for u, v, w in arestas:                        ⟦laco⟧
    a, b = acha(u), acha(v)
    if a != b:                                 ⟦testa⟧
        pai[a] = b                             ⟦aceita⟧
        total += w                             ⟦aceita⟧
    # senão: formaria ciclo                    ⟦descarta,fim⟧`,
    csharp: `arestas.Sort((x, y) => x.w.CompareTo(y.w));    ⟦ordena⟧
foreach (var (u, v, w) in arestas)             ⟦laco⟧
{
    int a = Acha(u), b = Acha(v);
    if (a != b)                                ⟦testa⟧
    {
        pai[a] = b;                            ⟦aceita⟧
        total += w;                            ⟦aceita⟧
    }                                          ⟦descarta⟧
}                                              ⟦fim⟧`,
  },
  *passos(e) {
    const g = grafoDe(e), def = PONDERADO, n = g.rotulos.length;
    const ordem = g.arestas.map((_, k) => k).sort((p, q) => g.arestas[p]![2] - g.arestas[q]![2] || p - q);
    const pai = Array.from({ length: n }, (_, i) => i);
    const acha = (x: number): number => (pai[x] === x ? x : (pai[x] = acha(pai[x]!)));
    const estado: Record<number, Destaque> = {};
    const aceitas: string[] = [];
    let total = 0;
    const nome = (k: number) => `${g.rotulos[g.arestas[k]![0]]}-${g.rotulos[g.arestas[k]![1]]}`;
    const foto = (linha: string, explicacao: string, atual: number | null, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        desenhoDoGrafo(g, def, { a: { ...estado, ...(atual !== null ? { [atual]: 'atual' as Destaque } : {}) } }, 'Grafo (verde: aceita; apagada: descartada)'),
        { tipo: 'vetor', modo: 'caixas', titulo: 'Arestas aceitas', valores: [...aceitas] },
        {
          tipo: 'tabela', titulo: 'Arestas em ordem de peso', colunas: ordem.map(nome), linhas: ['peso'], celulas: [ordem.map((k) => String(g.arestas[k]![2]))],
          destaques: ordem.flatMap((k, c) => (k === atual ? [{ l: 0, c, d: 'atual' as Destaque }] : estado[k] === 'ok' ? [{ l: 0, c, d: 'ok' as Destaque }] : estado[k] === 'apagado' ? [{ l: 0, c, d: 'apagado' as Destaque }] : [])),
        },
      ],
      linha, explicacao, variaveis: { 'peso total': total }, ...extra,
    });
    yield foto('ordena', `Arestas ordenadas por peso: ${ordem.map((k) => `${nome(k)} (${g.arestas[k]![2]})`).join(', ')}.`, null);
    for (const [i, k] of ordem.entries()) {
      const [u, v, w] = g.arestas[k]!;
      if (acha(u) !== acha(v)) {
        pai[acha(u)] = acha(v);
        estado[k] = 'ok';
        aceitas.push(nome(k));
        total += w;
        yield foto('aceita', `${nome(k)} (${w}): ${g.rotulos[u]} e ${g.rotulos[v]} estão em grupos diferentes. Aceita; total ${total}.`, k, { marco: `aresta ${i + 1}` });
      } else {
        estado[k] = 'apagado';
        yield foto('descarta', `${nome(k)} (${w}): ${g.rotulos[u]} e ${g.rotulos[v]} já estão ligados pela árvore. Descarta (formaria ciclo).`, k, { marco: `aresta ${i + 1}` });
      }
    }
    yield foto('fim', `${aceitas.length} arestas aceitas (n − 1 = ${n - 1} se o grafo for conexo), peso ${total}.`, null);
  },
};

export const VISUALIZACOES_GRAFOS: Visualizacao[] = [representacoes, bfs, dfs, topologica, componentes, dijkstra, bellmanFord, prim, kruskal];
