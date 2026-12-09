import { describe, expect, it } from 'vitest';
import { nota, SONS } from './sons';

describe('sons', () => {
  it('converte notas em frequência', () => {
    expect(nota('A4')).toBe(440);
    expect(nota('C5')).toBeCloseTo(523.25, 1);
    expect(nota('C#6')).toBeCloseTo(1108.73, 1);
    expect(() => nota('H2')).toThrow();
  });
  it('lista cada som uma vez', () => {
    expect(new Set(SONS.map((s) => s.id)).size).toBe(SONS.length);
  });
});
