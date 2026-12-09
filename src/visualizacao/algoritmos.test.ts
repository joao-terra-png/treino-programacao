import { describe, expect, it } from 'vitest';
import { VISUALIZACOES, VISUALIZACAO } from './registro';
import { aleatorio, entradaPadrao, gerarVetor, lerRotulos, lerVetor, LINGUAGENS_VIS, todosOsPassos, type Desenho, type Entrada, type Passo } from './tipos';

const ultimo = (id: string, e: Entrada): Passo => todosOsPassos(VISUALIZACAO.get(id)!, e).at(-1)!;
const vetorDe = (p: Passo, k = 0) => (p.desenhos[k] as Extract<Desenho, { tipo: 'vetor' }>).valores;

describe('geradores de passos', () => {
  const rnd = aleatorio(42);
  const vetores = [[5], [3, 3, 3], [9, 1], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], ...Array.from({ length: 20 }, () => gerarVetor('aleatoria', 2 + Math.floor(rnd() * 12), 0, 99, rnd))];

  it('maior elemento', () => {
    for (const v of vetores) expect(ultimo('maior-elemento', { vetor: v }).variaveis?.maior).toBe(Math.max(...v));
  });

  it('busca linear (achando e não achando)', () => {
    for (const v of vetores) {
      for (const x of [v[v.length - 1]!, v[0]!, 100]) {
        const p = ultimo('busca-linear', { vetor: v, extra: x });
        expect(p.variaveis?.pos).toBe(v.indexOf(x));
        expect(p.contadores?.['comparações']).toBe(v.includes(x) ? v.indexOf(x) + 1 : v.length);
      }
    }
  });

  it('bubble sort ordena e conta as trocas (= inversões)', () => {
    for (const v of vetores.filter((x) => x.length >= 2)) {
      const p = ultimo('bubble-sort', { vetor: v });
      expect(vetorDe(p)).toEqual([...v].sort((a, b) => a - b));
      let inversoes = 0;
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (v[i]! > v[j]!) inversoes++;
      expect(p.contadores?.trocas).toBe(inversoes);
    }
    // Já ordenado: uma passada só (n - 1 comparações) e para.
    expect(ultimo('bubble-sort', { vetor: [1, 2, 3, 4, 5] }).contadores?.['comparações']).toBe(4);
  });

  it('pilha inverte o texto', () => {
    for (const s of ['PILHA', 'a', 'ovo', 'Fila 123']) expect(ultimo('inverter-com-pilha', { texto: s }).variaveis?.r).toBe(`"${[...s].reverse().join('')}"`);
  });

  it('fila atende na ordem de chegada', () => {
    const p = ultimo('fila-de-atendimento', { texto: 'Ana Bia - Caio - - - Davi' });
    expect(vetorDe(p, 2)).toEqual(['Ana', 'Bia', 'Caio']);
    expect((p.desenhos[1] as Extract<Desenho, { tipo: 'fila' }>).itens).toEqual(['Davi']);
  });

  it('tabuada preenche a tabela', () => {
    const p = ultimo('tabuada', { numeros: [3, 4] });
    expect((p.desenhos[0] as Extract<Desenho, { tipo: 'tabela' }>).celulas).toEqual([['1', '2', '3', '4'], ['2', '4', '6', '8'], ['3', '6', '9', '12']]);
    expect(p.contadores?.['multiplicações']).toBe(12);
  });
});

describe('consistência das visualizações', () => {
  for (const vis of VISUALIZACOES) {
    it(`${vis.id}: todo rótulo usado existe no código das 4 linguagens`, () => {
      const e = entradaPadrao(vis);
      const passos = todosOsPassos(vis, e);
      expect(passos.length).toBeGreaterThan(1);
      const usados = new Set(passos.map((p) => p.linha).filter((l): l is string => typeof l === 'string'));
      const linguagens = LINGUAGENS_VIS.filter((l) => vis.codigos[l] !== undefined);
      expect(linguagens.length).toBeGreaterThan(0);
      for (const l of linguagens) {
        const { rotulos } = lerRotulos(vis.codigos[l]!);
        for (const r of usados) expect(rotulos.has(r), `${l} não tem ⟦${r}⟧`).toBe(true);
      }
    });
  }
});

describe('entradas', () => {
  const def = { tipo: 'vetor' as const, padrao: [], min: 0, max: 99, tamanhoMin: 2, tamanhoMax: 5 };
  it('lê e valida o vetor digitado', () => {
    expect(lerVetor('5 3, 8;1', def)).toEqual([5, 3, 8, 1]);
    expect(lerVetor('5 x', def)).toMatch(/"x"/);
    expect(lerVetor('5 300', def)).toMatch(/0 a 99/);
    expect(lerVetor('5', def)).toMatch(/de 2 a 5/);
  });
  it('gera vetores ordenados, invertidos e quase ordenados', () => {
    const rnd = aleatorio(7);
    const o = gerarVetor('ordenada', 10, 0, 50, rnd);
    expect(o).toEqual([...o].sort((a, b) => a - b));
    const inv = gerarVetor('invertida', 10, 0, 50, rnd);
    expect(inv).toEqual([...inv].sort((a, b) => b - a));
    expect(gerarVetor('quase', 10, 0, 50, rnd)).toHaveLength(10);
  });
  it('rótulos saem do código e guardam a linha', () => {
    const c = lerRotulos('a = 1   ⟦x⟧\nb = 2\nc = 3 ⟦y,x⟧');
    expect(c.linhas).toEqual(['a = 1', 'b = 2', 'c = 3']);
    expect(c.rotulos.get('x')).toEqual([0, 2]);
  });
});

describe('ordenação, busca e estruturas lineares (Fase 5)', () => {
  const rnd = aleatorio(7);
  const vetores = [[5], [2, 1], [3, 3, 3], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], ...Array.from({ length: 25 }, () => gerarVetor('aleatoria', 2 + Math.floor(rnd() * 12), 1, 99, rnd))];
  const ordenado = (v: number[]) => [...v].sort((a, b) => a - b);

  for (const id of ['bubble-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'heap-sort']) {
    it(`${id} ordena`, () => {
      for (const v of vetores) expect(vetorDe(ultimo(id, { vetor: v })), `${id} ${v}`).toEqual(ordenado(v));
    });
  }

  it('quick sort ordena com os três pivôs; pivô "último" em vetor ordenado tem profundidade n − 1', () => {
    for (const escolha of [0, 1, 2]) for (const v of vetores) expect(vetorDe(ultimo('quick-sort', { vetor: v, escolha }))).toEqual(ordenado(v));
    const v = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(ultimo('quick-sort', { vetor: v, escolha: 0 }).contadores?.['profundidade máxima']).toBe(7);
    expect(ultimo('quick-sort', { vetor: v, escolha: 1 }).contadores?.['profundidade máxima']).toBeLessThanOrEqual(3);
  });

  it('counting e radix ordenam', () => {
    for (const v of vetores) {
      const pequenos = v.map((x) => x % 10);
      expect(vetorDe(ultimo('counting-sort', { vetor: pequenos }))).toEqual(ordenado(pequenos));
      const grandes = v.map((x) => (x * 37) % 1000);
      expect(vetorDe(ultimo('radix-sort', { vetor: grandes }))).toEqual(ordenado(grandes));
    }
  });

  it('marcos: um por passada, em ordem, no estado certo', () => {
    const v = [29, 10, 14, 37, 13];
    const passos = todosOsPassos(VISUALIZACAO.get('selection-sort')!, { vetor: v });
    const marcos = passos.filter((p) => p.marco);
    expect(marcos.map((p) => p.marco)).toEqual(['passada 1', 'passada 2', 'passada 3', 'passada 4']);
    expect(vetorDe(marcos[0]!)).toEqual([10, 29, 14, 37, 13]);
    const ins = todosOsPassos(VISUALIZACAO.get('insertion-sort')!, { vetor: v }).filter((p) => p.marco);
    expect(vetorDe(ins[1]!)).toEqual([10, 14, 29, 37, 13]);
    const bolha = todosOsPassos(VISUALIZACAO.get('bubble-sort')!, { vetor: v }).filter((p) => p.marco);
    expect(vetorDe(bolha[0]!)).toEqual([10, 14, 29, 13, 37]);
    // Nenhuma visualização repete um marco (os exercícios pegam o primeiro).
    for (const vis of VISUALIZACOES) {
      const ms = todosOsPassos(vis, entradaPadrao(vis)).map((p) => p.marco).filter(Boolean);
      expect(new Set(ms).size, vis.id).toBe(ms.length);
    }
  });

  it('busca binária: qualquer e primeira ocorrência', () => {
    for (const v0 of vetores) {
      const v = ordenado(v0);
      for (const x of [v[0]!, v[v.length - 1]!, v[Math.floor(v.length / 2)]!, 100, 0]) {
        const pos = ultimo('busca-binaria', { vetor: v, extra: x, escolha: 0 }).variaveis?.pos as number;
        if (v.includes(x)) expect(v[pos]).toBe(x); else expect(pos).toBe(-1);
        expect(ultimo('busca-binaria', { vetor: v, extra: x, escolha: 1 }).variaveis?.pos).toBe(v.indexOf(x));
      }
    }
  });

  it('vetor dinâmico: capacidade potência de 2 e menos de 2n cópias', () => {
    for (const n of [1, 2, 3, 5, 8, 17, 40]) {
      const p = ultimo('vetor-dinamico', { numeros: [n] });
      expect(p.variaveis?.cap).toBe(2 ** Math.ceil(Math.log2(n)));
      expect(p.contadores?.['cópias']).toBeLessThan(2 * n);
    }
  });

  const valoresLista = (p: Passo) => (p.desenhos[0] as Extract<Desenho, { tipo: 'lista' }>).nos.map((n) => n.valor);

  it('listas ligadas', () => {
    expect(valoresLista(ultimo('lista-simples', { texto: '+3 +7 >9 ?9 -7 -4' }))).toEqual(['3', '9']);
    expect(valoresLista(ultimo('lista-simples', { texto: '>1 >2 -1 -2 +5' }))).toEqual(['5']);
    expect(valoresLista(ultimo('lista-dupla', { texto: '>5 >8 +2 -8 >4 -2' }))).toEqual(['', '5', '4']);
  });

  it('Josephus', () => {
    const josephus = (n: number, k: number) => { let r = 0; for (let i = 2; i <= n; i++) r = (r + k) % i; return r + 1; };
    for (let n = 2; n <= 12; n++) for (let k = 1; k <= 6; k++) {
      expect(valoresLista(ultimo('lista-circular', { numeros: [n, k] }))).toEqual([String(josephus(n, k))]);
    }
  });

  it('pilhas: parênteses e pós-fixa', () => {
    const resposta = (s: string) => ultimo('pilha-parenteses', { texto: s }).explicacao;
    expect(resposta('{[(a+b)*c]-(d)}')).toMatch(/balanceada!/);
    expect(resposta('{[(a+b)*c]-(d)}')).not.toMatch(/Desbalanceada/);
    for (const s of ['(]', '((', ')(', '{[}]']) expect(resposta(s)).toMatch(/Desbalanceada/);
    expect(ultimo('notacao-polonesa', { texto: '5 1 2 + 4 * + 3 -' }).explicacao).toBe('Resultado: 14.');
    expect(ultimo('notacao-polonesa', { texto: '7 2 /' }).explicacao).toBe('Resultado: 3.');
    expect(ultimo('notacao-polonesa', { texto: '1 +' }).explicacao).toMatch(/inválida/);
  });

  it('fila circular e deque', () => {
    const fila = ultimo('fila-circular', { texto: '+10 +20 +30 - +40 +50 - +60 +70 +80' });
    expect(vetorDe(fila, 1)).toEqual([10, 20]);
    expect(fila.variaveis?.tam).toBe(5);
    const d = ultimo('deque', { texto: 'f1 f2 i0 f3 ri rf i9 i8' });
    expect((d.desenhos[1] as Extract<Desenho, { tipo: 'fila' }>).itens).toEqual(['8', '9', '1', '2']);
  });
});
