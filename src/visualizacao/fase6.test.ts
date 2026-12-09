import { describe, expect, it } from 'vitest';
import { VISUALIZACOES, VISUALIZACAO } from './registro';
import { aleatorio, entradaPadrao, gerarVetor, lerGrafo, lerEntradaTexto, todosOsPassos, type Desenho, type Entrada, type GrafoEntrada, type NoArvore, type Passo } from './tipos';
import { layoutArvore } from './layout';
import { respostasEstado, valoresDoDesenho } from './estado';

const passos = (id: string, e: Entrada) => todosOsPassos(VISUALIZACAO.get(id)!, e, 20000);
const ultimo = (id: string, e: Entrada): Passo => passos(id, e).at(-1)!;
const desenho = <T extends Desenho['tipo']>(p: Passo, tipo: T, k = 0) => p.desenhos.filter((d) => d.tipo === tipo)[k] as Extract<Desenho, { tipo: T }>;
const rnd = aleatorio(2026);
const distintos = (n: number) => [...new Set(gerarVetor('aleatoria', n, 1, 99, rnd))];

describe('todas as visualizações', () => {
  for (const vis of VISUALIZACOES) {
    it(`${vis.id}: marcos não se repetem`, () => {
      const ms = todosOsPassos(vis, entradaPadrao(vis)).map((p) => p.marco).filter(Boolean);
      expect(new Set(ms).size).toBe(ms.length);
    });
  }
});

describe('recursão e backtracking', () => {
  const fib = (n: number): number => (n < 2 ? n : fib(n - 1) + fib(n - 2));
  it('Fibonacci: resultado e número de chamadas (ingênuo 2·fib(n+1) − 1; memoizado 2n − 1)', () => {
    for (let n = 1; n <= 7; n++) {
      const p = ultimo('fibonacci', { numeros: [n] });
      expect(p.variaveis?.resultado).toBe(fib(n));
      expect(p.contadores?.chamadas).toBe(2 * fib(n + 1) - 1);
      const m = ultimo('fibonacci-memo', { numeros: [n] });
      expect(m.variaveis?.resultado).toBe(fib(n));
      expect(m.contadores?.chamadas).toBe(n < 2 ? 1 : 2 * n - 1);
    }
  });
  it('Hanói: 2ⁿ − 1 movimentos e tudo no pino C, sem disco maior sobre menor', () => {
    for (let n = 1; n <= 5; n++) {
      const ps = passos('hanoi', { numeros: [n] });
      for (const p of ps) for (let k = 0; k < 3; k++) {
        const itens = desenho(p, 'pilha', k).itens.map(Number);
        expect(itens).toEqual([...itens].sort((a, b) => b - a));
      }
      const fim = ps.at(-1)!;
      expect(fim.contadores?.movimentos).toBe(2 ** n - 1);
      expect(desenho(fim, 'pilha', 2).itens).toHaveLength(n);
    }
  });
  it('permutações: n! linhas em ordem lexicográfica', () => {
    const p = ultimo('permutacoes', { numeros: [4] });
    const linhas = p.saida!.trim().split('\n');
    expect(linhas).toHaveLength(24);
    expect(new Set(linhas).size).toBe(24);
    expect([...linhas].sort()).toEqual(linhas);
  });
  it('N-rainhas: a solução não tem ataques', () => {
    for (const n of [4, 5, 6]) {
      const col = desenho(ultimo('n-rainhas', { numeros: [n] }), 'vetor').valores.map(Number);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        expect(col[i]).not.toBe(col[j]);
        expect(Math.abs(col[i]! - col[j]!)).not.toBe(j - i);
      }
    }
  });
});

describe('hashing', () => {
  it('encadeamento: toda chave na lista k mod m e α ≤ 1', () => {
    for (let t = 0; t < 20; t++) {
      const v = gerarVetor('aleatoria', 1 + Math.floor(rnd() * 14), 0, 99, rnd);
      const p = ultimo('hash-encadeamento', { vetor: v, extra: 2 + Math.floor(rnd() * 8) });
      const tab = desenho(p, 'tabela');
      const m = tab.celulas.length;
      const achadas = tab.celulas.flatMap((l, i) => (l[0] === '/' ? [] : l[0]!.split(' → ').map((x) => (expect(Number(x) % m).toBe(i), Number(x)))));
      expect(achadas.sort((a, b) => a - b)).toEqual([...new Set(v)].sort((a, b) => a - b));
      expect(achadas.length / m).toBeLessThanOrEqual(1);
    }
  });
  it('endereçamento aberto: todas as chaves na tabela, nas três sondagens', () => {
    for (let t = 0; t < 30; t++) {
      const v = gerarVetor('aleatoria', 1 + Math.floor(rnd() * 14), 0, 99, rnd);
      const p = ultimo('hash-aberto', { vetor: v, extra: 2 + Math.floor(rnd() * 12), escolha: t % 3 });
      const tab = desenho(p, 'vetor').valores.filter((x) => x !== '-').map(Number);
      expect(tab.sort((a, b) => a - b)).toEqual([...new Set(v)].sort((a, b) => a - b));
    }
  });
});

/** Árvore binária do desenho como objetos aninhados. */
interface B { k: number; e: B | null; d: B | null; cor?: string }
function binaria(d: Extract<Desenho, { tipo: 'arvore' }>): B | null {
  const por = new Map(d.nos.map((n) => [n.id, n]));
  const monta = (id: string | null | undefined): B | null => {
    const n = id ? por.get(id) : undefined;
    return n ? { k: Number(n.valor), e: monta(n.filhos[0]), d: monta(n.filhos[1]), ...(n.cor ? { cor: n.cor } : {}) } : null;
  };
  return monta(d.raizes[0]);
}
const emOrdem = (b: B | null): number[] => (b ? [...emOrdem(b.e), b.k, ...emOrdem(b.d)] : []);
const alt = (b: B | null): number => (b ? 1 + Math.max(alt(b.e), alt(b.d)) : 0);

describe('árvores', () => {
  it('percursos: em ordem dá as chaves ordenadas; os quatro visitam todos', () => {
    for (let t = 0; t < 10; t++) {
      const v = distintos(10);
      for (const escolha of [0, 1, 2, 3]) {
        const vis = desenho(ultimo('percursos', { vetor: v, escolha }), 'vetor').valores.map(Number);
        expect([...vis].sort((a, b) => a - b)).toEqual([...v].sort((a, b) => a - b));
        if (escolha === 1) expect(vis).toEqual([...v].sort((a, b) => a - b));
      }
    }
  });
  it('ABB: remover mantém a ordem e tira só x (folha, um filho, dois filhos)', () => {
    for (let t = 0; t < 30; t++) {
      const v = distintos(9);
      const x = v[Math.floor(rnd() * v.length)]!;
      const b = binaria(desenho(ultimo('abb', { vetor: v, extra: x, escolha: 1 }), 'arvore'));
      expect(emOrdem(b)).toEqual(v.filter((y) => y !== x).sort((p, q) => p - q));
    }
  });
  it('AVL: continua de busca e equilibrada em toda inserção', () => {
    const equilibrada = (b: B | null): boolean => !b || (Math.abs(alt(b.e) - alt(b.d)) <= 1 && equilibrada(b.e) && equilibrada(b.d));
    for (let t = 0; t < 30; t++) {
      const v = t === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : distintos(12);
      for (const p of passos('avl', { vetor: v }).filter((p) => p.marco)) {
        const b = binaria(desenho(p, 'arvore'));
        expect(equilibrada(b)).toBe(true);
        expect(emOrdem(b)).toEqual([...emOrdem(b)].sort((x, y) => x - y));
      }
    }
  });
  it('rubro-negra: raiz preta, sem vermelho com filho vermelho, mesma altura negra', () => {
    const negra = (b: B | null): number => {
      if (!b) return 1;
      if (b.cor === 'vermelho') for (const f of [b.e, b.d]) expect(f?.cor).not.toBe('vermelho');
      const l = negra(b.e), r = negra(b.d);
      expect(l).toBe(r);
      return l + (b.cor === 'preto' ? 1 : 0);
    };
    for (let t = 0; t < 30; t++) {
      const v = t === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : distintos(12);
      for (const p of passos('rubro-negra', { vetor: v }).filter((p) => p.marco)) {
        const b = binaria(desenho(p, 'arvore'));
        expect(b?.cor).toBe('preto');
        negra(b);
        expect(emOrdem(b)).toEqual([...emOrdem(b)].sort((x, y) => x - y));
      }
    }
  });
  it('B-tree: de 1 a 3 chaves, folhas no mesmo nível, chaves em ordem', () => {
    for (let t = 0; t < 20; t++) {
      const v = [...new Set(gerarVetor('aleatoria', 16, 1, 99, rnd))];
      const d = desenho(ultimo('b-tree', { vetor: v }), 'arvore');
      const por = new Map(d.nos.map((n) => [n.id, n]));
      const folhas = new Set<number>();
      const chaves: number[] = [];
      const visita = (n: NoArvore, nivel: number) => {
        const ks = n.valor.split(' ').map(Number);
        expect(ks.length).toBeGreaterThanOrEqual(1);
        expect(ks.length).toBeLessThanOrEqual(3);
        if (!n.filhos.length) { folhas.add(nivel); chaves.push(...ks); return; }
        expect(n.filhos.length).toBe(ks.length + 1);
        n.filhos.forEach((f, i) => { visita(por.get(f!)!, nivel + 1); if (i < ks.length) chaves.push(ks[i]!); });
      };
      visita(por.get(d.raizes[0]!)!, 0);
      expect(folhas.size).toBe(1);
      expect(chaves).toEqual([...v].sort((a, b) => a - b));
    }
  });
  it('heap: os removidos saem em ordem e o vetor continua heap', () => {
    for (let t = 0; t < 20; t++) {
      const v = gerarVetor('aleatoria', 1 + Math.floor(rnd() * 12), 1, 99, rnd);
      for (const escolha of [0, 1]) {
        const p = ultimo('heap', { vetor: v, extra: v.length, escolha });
        const saida = desenho(p, 'vetor', 1).valores.map(Number);
        expect(saida).toEqual([...v].sort((a, b) => (escolha ? b - a : a - b)));
        const q = ultimo('heap', { vetor: v, extra: 0, escolha });
        const h = desenho(q, 'vetor').valores.map(Number);
        for (let i = 1; i < h.length; i++) expect(escolha ? h[(i - 1) >> 1]! >= h[i]! : h[(i - 1) >> 1]! <= h[i]!).toBe(true);
      }
    }
  });
  it('trie: um nó por prefixo distinto', () => {
    const palavras = ['casa', 'casco', 'caso', 'cama', 'gato', 'gata', 'casa'];
    const prefixos = new Set(palavras.flatMap((p) => [...p].map((_, k) => p.slice(0, k + 1))));
    expect(ultimo('trie', { texto: palavras.join(' ') }).contadores?.['nós']).toBe(prefixos.size + 1);
  });
  it('union-find: os conjuntos finais são os do union ingênuo', () => {
    for (let t = 0; t < 20; t++) {
      const pares = Array.from({ length: 6 }, () => [Math.floor(rnd() * 10), Math.floor(rnd() * 10)]);
      const p = ultimo('union-find', { texto: pares.map(([a, b]) => `${a}-${b}`).join(' ') });
      const pai = desenho(p, 'vetor').valores.map(Number);
      const raiz = (x: number): number => (pai[x] === x ? x : raiz(pai[x]!));
      const grupo = Array.from({ length: pai.length }, (_, i) => i);
      for (const [a, b] of pares) { const ga = grupo[a!]!, gb = grupo[b!]!; for (let i = 0; i < grupo.length; i++) if (grupo[i] === gb) grupo[i] = ga; }
      for (let i = 0; i < pai.length; i++) for (let j = 0; j < pai.length; j++) expect(raiz(i) === raiz(j)).toBe(grupo[i] === grupo[j]);
    }
  });
  it('layout: nós do mesmo nível não se sobrepõem', () => {
    for (const id of ['abb', 'avl', 'b-tree', 'heap', 'trie', 'union-find', 'percursos']) {
      const vis = VISUALIZACAO.get(id)!;
      for (const p of todosOsPassos(vis, entradaPadrao(vis))) {
        for (const d of p.desenhos) {
          if (d.tipo !== 'arvore') continue;
          const { pos } = layoutArvore(d);
          const caixas = [...pos.values()].sort((a, b) => a.y - b.y || a.x - b.x);
          for (let i = 1; i < caixas.length; i++) {
            const a = caixas[i - 1]!, b = caixas[i]!;
            if (a.y === b.y) expect(b.x - b.w / 2).toBeGreaterThanOrEqual(a.x + a.w / 2);
          }
        }
      }
    }
  });
});

function grafoAleatorio(n: number, m: number, pesos = true, min = 1): GrafoEntrada {
  const arestas: [number, number, number][] = [];
  for (let t = 0; t < m * 3 && arestas.length < m; t++) {
    const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n);
    if (a === b || arestas.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) continue;
    arestas.push([a, b, pesos ? min + Math.floor(rnd() * (20 - min)) : 1]);
  }
  return { rotulos: [...'ABCDEFGHIJ'].slice(0, n), pos: Array.from({ length: n }, () => [0, 0]), arestas };
}

describe('grafos', () => {
  const floyd = (g: GrafoEntrada, dirigido: boolean) => {
    const n = g.rotulos.length;
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [a, b, w] of g.arestas) { d[a]![b] = Math.min(d[a]![b]!, w); if (!dirigido) d[b]![a] = Math.min(d[b]![a]!, w); }
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i]![j] = Math.min(d[i]![j]!, d[i]![k]! + d[k]![j]!);
    return d[0]!.map((x) => (x === Infinity ? '∞' : String(x)));
  };
  it('BFS: distância em arestas; Dijkstra: menores distâncias', () => {
    for (let t = 0; t < 30; t++) {
      const g = grafoAleatorio(2 + Math.floor(rnd() * 8), Math.floor(rnd() * 14));
      const dij = desenho(ultimo('dijkstra', { grafo: g }), 'vetor').valores;
      expect(dij).toEqual(floyd(g, false));
      const g1 = { ...g, arestas: g.arestas.map(([a, b]) => [a, b, 1] as [number, number, number]) };
      const bfs = ultimo('bfs', { grafo: g1 });
      const dist = floyd(g1, false);
      expect(bfs.variaveis?.dist).toBe(`[${dist.map((x, k) => `${g.rotulos[k]}:${x === '∞' ? '-' : x}`).join(' ')}]`);
    }
  });
  it('Bellman-Ford: exemplo com pesos negativos e detecção de ciclo negativo', () => {
    const vis = VISUALIZACAO.get('bellman-ford')!;
    const p = ultimo('bellman-ford', entradaPadrao(vis));
    expect(desenho(p, 'vetor').valores).toEqual(['0', '2', '4', '7', '-2']);
    expect(p.variaveis?.ciclo).toBe('não');
    const g = lerGrafo('A-B:1 B-C:-3 C-A:1', vis.entrada as Extract<typeof vis.entrada, { tipo: 'grafo' }>) as GrafoEntrada;
    expect(ultimo('bellman-ford', { grafo: g }).variaveis?.ciclo).toBe('sim');
  });
  it('Prim e Kruskal dão o mesmo peso', () => {
    for (let t = 0; t < 30; t++) {
      const n = 2 + Math.floor(rnd() * 8);
      const g = grafoAleatorio(n, n - 1 + Math.floor(rnd() * 10));
      // Conexo: liga i a i + 1 se faltar.
      for (let i = 0; i + 1 < n; i++) if (!g.arestas.some(([a, b]) => (a === i && b === i + 1) || (a === i + 1 && b === i))) g.arestas.push([i, i + 1, 19]);
      expect(ultimo('prim', { grafo: g }).variaveis?.['peso total']).toBe(ultimo('kruskal', { grafo: g }).variaveis?.['peso total']);
    }
  });
  it('ordenação topológica respeita as arestas', () => {
    const vis = VISUALIZACAO.get('topologica')!;
    const g = entradaPadrao(vis).grafo!;
    const ordem = desenho(ultimo('topologica', { grafo: g }), 'vetor').valores as string[];
    expect(ordem).toHaveLength(g.rotulos.length);
    for (const [a, b] of g.arestas) expect(ordem.indexOf(g.rotulos[a]!)).toBeLessThan(ordem.indexOf(g.rotulos[b]!));
  });
  it('componentes do exemplo', () => {
    expect(ultimo('componentes', entradaPadrao(VISUALIZACAO.get('componentes')!)).variaveis?.componentes).toBe(3);
  });
  it('lerGrafo valida o texto', () => {
    const def = { tipo: 'grafo' as const, padrao: '', pesos: true };
    expect(lerGrafo('A-B', def)).toMatch(/peso/);
    expect(lerGrafo('A-A:1', def)).toMatch(/laço/);
    expect(lerGrafo('A-B:1 B-A:2', def)).toMatch(/repetida/);
    expect(lerGrafo('A-Z:1', def)).toMatch(/não é um vértice/);
    const g = lerGrafo('b-c:3 A', def) as GrafoEntrada;
    expect(g.rotulos).toEqual(['A', 'B', 'C']);
    expect(g.arestas).toEqual([[1, 2, 3]]);
    expect(typeof lerGrafo('A-B:1 B-A:2', { ...def, dirigido: true })).toBe('object');
  });
});

describe('técnicas e programação dinâmica', () => {
  it('troco: PD acha o mínimo; o guloso falha em 1, 3, 4 e valor 6', () => {
    for (let t = 0; t < 20; t++) {
      const moedas = [...new Set([1, ...gerarVetor('aleatoria', 3, 2, 12, rnd)])];
      const valor = 1 + Math.floor(rnd() * 30);
      const melhor = Array(valor + 1).fill(Infinity);
      melhor[0] = 0;
      for (let v = 1; v <= valor; v++) for (const c of moedas) if (c <= v) melhor[v] = Math.min(melhor[v], melhor[v - c] + 1);
      expect(ultimo('troco', { vetor: moedas, extra: valor, escolha: 0 }).variaveis?.resultado).toBe(melhor[valor]);
    }
    expect(ultimo('troco', { vetor: [1, 3, 4], extra: 6, escolha: 0 }).variaveis?.resultado).toBe(2);
    expect(ultimo('troco', { vetor: [1, 3, 4], extra: 6, escolha: 1 }).contadores?.moedas).toBe(3);
  });
  it('mochila: igual à força bruta', () => {
    for (let t = 0; t < 20; t++) {
      const itens = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => [1 + Math.floor(rnd() * 6), Math.floor(rnd() * 20)] as const);
      const W = 1 + Math.floor(rnd() * 12);
      let melhor = 0;
      for (let s = 0; s < 1 << itens.length; s++) {
        let p = 0, v = 0;
        itens.forEach(([pi, vi], k) => { if (s & (1 << k)) { p += pi; v += vi; } });
        if (p <= W) melhor = Math.max(melhor, v);
      }
      expect(ultimo('mochila', { texto: `${W} ${itens.map(([p, v]) => `${p}:${v}`).join(' ')}` }).variaveis?.resultado).toBe(melhor);
    }
  });
  it('LCS do exemplo clássico tem tamanho 4', () => {
    expect(String(ultimo('lcs', { texto: 'ABCBDAB BDCABA' }).variaveis?.resultado)).toHaveLength(4);
  });
  it('dois ponteiros, janela e seleção de atividades', () => {
    expect(ultimo('dois-ponteiros', { vetor: [1, 3, 4, 6, 8, 11], extra: 14 }).variaveis).toMatchObject({ s: 14 });
    expect(ultimo('janela-deslizante', { vetor: [4, 2, 12, 3, 8, 1, 9], extra: 3 }).variaveis?.melhor).toBe(23);
    expect(desenho(ultimo('selecao-de-atividades', entradaPadrao(VISUALIZACAO.get('selecao-de-atividades')!)), 'vetor').valores).toEqual(['1-4', '5-7', '8-11', '12-16']);
  });
});

describe('exercícios de estado com árvores e grafos', () => {
  it('árvore em pré-ordem, com a cor na rubro-negra', () => {
    const d: Desenho = { tipo: 'arvore', raizes: ['a'], nos: [{ id: 'a', valor: '10', cor: 'preto', filhos: ['b', null] }, { id: 'b', valor: '5', cor: 'vermelho', filhos: [] }] };
    expect(valoresDoDesenho(d)).toEqual(['10P', '5V']);
  });
  it('entrada de grafo pelo texto e marcos da BFS', () => {
    const vis = VISUALIZACAO.get('bfs')!;
    const e = lerEntradaTexto(vis, 'A-B A-C B-D');
    const r = respostasEstado(vis, e, [{ marco: 'visita 3' }]);
    expect('erro' in r ? r.erro : r.certas[0]).toEqual(['A', 'B', 'C']);
  });
});
