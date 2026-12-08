import { describe, expect, it } from 'vitest';
import { VISUALIZACOES, VISUALIZACAO } from './registro';
import { aleatorio, gerarVetor, lerRotulos, lerVetor, LINGUAGENS_VIS, todosOsPassos, type Desenho, type Entrada, type Passo } from './tipos';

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
      const e: Entrada = vis.entrada.tipo === 'vetor'
        ? { vetor: vis.entrada.padrao, ...(vis.entrada.extra ? { extra: vis.entrada.extra.padrao } : {}) }
        : vis.entrada.tipo === 'texto' ? { texto: vis.entrada.padrao } : { numeros: vis.entrada.campos.map((c) => c.padrao) };
      const passos = todosOsPassos(vis, e);
      expect(passos.length).toBeGreaterThan(1);
      const usados = new Set(passos.map((p) => p.linha).filter((l): l is string => typeof l === 'string'));
      for (const l of LINGUAGENS_VIS) {
        const { rotulos } = lerRotulos(vis.codigos[l]);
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
