import { describe, expect, it } from 'vitest';
import { layoutCommits } from './grafo';

describe('layoutCommits', () => {
  it('histórico linear fica numa coluna só', () => {
    const l = layoutCommits([{ oid: 'c', pais: ['b'] }, { oid: 'b', pais: ['a'] }, { oid: 'a', pais: [] }]);
    expect([...l.pos.values()].map((p) => p.coluna)).toEqual([0, 0, 0]);
    expect(l.colunas).toBe(1);
  });

  it('merge: o primeiro pai segue na coluna do filho e o segundo abre outra', () => {
    const l = layoutCommits([
      { oid: 'm', pais: ['x', 'y'] }, { oid: 'y', pais: ['a'] }, { oid: 'x', pais: ['a'] }, { oid: 'a', pais: [] },
    ]);
    expect(l.pos.get('m')!.coluna).toBe(0);
    expect(l.pos.get('x')!.coluna).toBe(0);
    expect(l.pos.get('y')!.coluna).toBe(1);
    expect(l.pos.get('a')!.coluna).toBe(0);
    expect(l.colunas).toBe(2);
  });
});
