import { describe, expect, it } from 'vitest';
import { layoutMapa } from './layout-mapa';

// Todas as linhas previstas, com números de estações parecidos com os reais.
const TODAS = [
  { id: 'logica', estacoes: 12 }, { id: 'python', de: 'logica', estacoes: 13 }, { id: 'csharp', de: 'python', estacoes: 14 },
  { id: 'problemas', de: 'python', estacoes: 18 }, { id: 'c', de: 'logica', estacoes: 10 }, { id: 'aed', de: 'c', estacoes: 27 },
  { id: 'aoc', de: 'c', estacoes: 14 }, { id: 'eletronica', de: 'aoc', estacoes: 12 }, { id: 'web', de: 'logica', estacoes: 16 },
  { id: 'git', de: 'logica', estacoes: 12 },
];

describe('layoutMapa', () => {
  const { linhas, baldeacoes } = layoutMapa(TODAS, 15);

  it('põe cada linha numa fileira própria, na ordem da árvore', () => {
    expect(linhas.map((l) => l.id)).toEqual(['logica', 'python', 'csharp', 'problemas', 'c', 'aed', 'aoc', 'eletronica', 'web', 'git']);
  });

  it('começa a filha na última estação da mãe', () => {
    const x = (id: string) => linhas.find((l) => l.id === id)!;
    expect(x('python').x0).toBe(x('logica').x1);
    expect(x('aed').x0).toBe(x('c').x1);
    expect(x('eletronica').x0).toBe(x('aoc').x1);
  });

  it('nenhuma baldeação atravessa uma linha', () => {
    expect(baldeacoes).toHaveLength(4);
    for (const b of baldeacoes)
      for (const l of linhas) if (l.fileira > b.f0 && l.fileira <= b.f1) expect(l.x0).toBeGreaterThanOrEqual(b.x);
  });

  it('linha cuja mãe ainda não existe vira raiz', () => {
    expect(layoutMapa([{ id: 'eletronica', de: 'aoc', estacoes: 3 }], 15).linhas[0]).toEqual({ id: 'eletronica', fileira: 0, x0: 0, x1: 30 });
  });
});
