import { describe, expect, it } from 'vitest';
import { frequenciaDaAltura, nota, SONS } from './sons';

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

describe('notas do player', () => {
  it('valor maior = nota mais aguda, dentro de C4..C6', () => {
    expect(frequenciaDaAltura(0)).toBeCloseTo(nota('C4'));
    expect(frequenciaDaAltura(1)).toBeCloseTo(nota('C6'));
    expect(frequenciaDaAltura(0.5)).toBeGreaterThan(frequenciaDaAltura(0.3));
    expect(frequenciaDaAltura(-3)).toBe(frequenciaDaAltura(0));
  });
});
