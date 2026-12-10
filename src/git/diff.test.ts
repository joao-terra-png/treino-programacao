import { describe, expect, it } from 'vitest';
import { diffLinhas, trechos } from './diff';

describe('diff', () => {
  it('troca de linha: a removida vem antes da acrescentada', () => {
    expect(diffLinhas('a\nb\nc\n', 'a\nB\nc\n').map((o) => `${o.tipo}${o.texto}`)).toEqual([' a', '-b', '+B', ' c']);
  });

  it('trecho com cabeçalho @@ e 3 linhas de contexto', () => {
    const a = Array.from({ length: 10 }, (_, i) => `l${i + 1}`).join('\n');
    const b = a.replace('l5', 'L5');
    expect(trechos(a, b)).toEqual(['@@ -2,7 +2,7 @@', ' l2', ' l3', ' l4', '-l5', '+L5', ' l6', ' l7', ' l8']);
  });

  it('sem mudança, sem trechos; arquivo novo começa em -0,0', () => {
    expect(trechos('x\n', 'x\n')).toEqual([]);
    expect(trechos('', 'a\n')[0]).toBe('@@ -0,0 +1 @@');
  });
});
