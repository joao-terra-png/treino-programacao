import { describe, expect, it } from 'vitest';
import { notaDoPasso } from './sonorizar';
import { VISUALIZACAO } from './registro';
import { todosOsPassos } from './tipos';
import type { Destaque, Passo } from './tipos';

const vetor = (valores: number[], destaques: Record<number, Destaque>): Passo =>
  ({ desenhos: [{ tipo: 'vetor', modo: 'barras', valores, destaques }], explicacao: '' });

describe('som dos passos', () => {
  it('comparar dois elementos: duas alturas, a do maior mais aguda', () => {
    const n = notaDoPasso(vetor([10, 50, 30], { 0: 'comparando', 1: 'comparando' }));
    expect(n).toEqual({ tipo: 'comparar', alturas: [0, 1] });
  });

  it('troca vence comparação no mesmo passo', () => {
    expect(notaDoPasso(vetor([1, 2, 3], { 0: 'comparando', 2: 'trocando' }))?.tipo).toBe('trocar');
  });

  it('sem destaque, sem nota; valores iguais ficam no meio', () => {
    expect(notaDoPasso(vetor([1, 2], {}))).toBeNull();
    expect(notaDoPasso(vetor([4, 4], { 1: 'atual' }))).toEqual({ tipo: 'visitar', alturas: [0.5] });
  });

  it('grafo: a letra do vértice visitado é a altura', () => {
    const p: Passo = { explicacao: '', desenhos: [{ tipo: 'grafo', arestas: [], vertices: [
      { id: 0, rotulo: 'A', x: 0, y: 0 }, { id: 1, rotulo: 'B', x: 0, y: 0, destaque: 'atual' }, { id: 2, rotulo: 'C', x: 0, y: 0 },
    ] }] };
    expect(notaDoPasso(p)).toEqual({ tipo: 'visitar', alturas: [0.5] });
  });

  it('um bubble sort de verdade soa em quase todos os passos', () => {
    const passos = todosOsPassos(VISUALIZACAO.get('bubble-sort')!, { vetor: [5, 1, 4, 2] });
    const comSom = passos.filter((p) => notaDoPasso(p)).length;
    expect(comSom / passos.length).toBeGreaterThan(0.6);
    for (const p of passos) for (const a of notaDoPasso(p)?.alturas ?? []) expect(a).toBeGreaterThanOrEqual(0);
  });
});
