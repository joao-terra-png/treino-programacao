import { describe, expect, it } from 'vitest';
import { compararEstado, lerValores, respostasEstado } from './estado';
import { VISUALIZACAO } from './registro';

describe('exercícios de estado', () => {
  it('respostas a partir dos marcos', () => {
    const r = respostasEstado(VISUALIZACAO.get('selection-sort')!, { vetor: [29, 10, 14, 37, 13] }, [{ marco: 'passada 1' }, { marco: 'passada 2' }]);
    if ('erro' in r) throw new Error(r.erro);
    expect(r.certas).toEqual([['10', '29', '14', '37', '13'], ['10', '13', '14', '37', '29']]);
    expect(r.rotulos[0]).toBe('Depois de: passada 1');
  });

  it('campo, pilha e lista (sem o sentinela)', () => {
    const b = respostasEstado(VISUALIZACAO.get('busca-binaria')!, { vetor: [1, 3, 5, 7, 9, 11, 13], extra: 11, escolha: 0 }, [{ marco: 'iteração 1', campo: 'ini' }]);
    expect('erro' in b ? b.erro : b.certas).toEqual([['4']]);
    const p = respostasEstado(VISUALIZACAO.get('notacao-polonesa')!, { texto: '5 1 2 + 4 * + 3 -' }, [{ marco: 'token 4' }]);
    expect('erro' in p ? p.erro : p.certas).toEqual([['5', '3']]);
    const l = respostasEstado(VISUALIZACAO.get('lista-dupla')!, { texto: '>5 >8 +2' }, [{ marco: 'operação 3' }]);
    expect('erro' in l ? l.erro : l.certas).toEqual([['2', '5', '8']]);
  });

  it('marco que não acontece vira erro', () => {
    const r = respostasEstado(VISUALIZACAO.get('bubble-sort')!, { vetor: [1, 2, 3] }, [{ marco: 'passada 2' }]);
    expect(r).toMatchObject({ erro: expect.stringMatching(/não acontece/) });
  });

  it('comparação tolerante a separadores', () => {
    expect(lerValores('1, 2;3  4')).toEqual(['1', '2', '3', '4']);
    expect(lerValores('3 → 9 -> 4')).toEqual(['3', '9', '4']);
    expect(compararEstado(['1', '2'], ' 1 2 ')).toBe(true);
    expect(compararEstado(['1', '2'], '2 1')).toBe(false);
    expect(compararEstado(['1', '2'], '1 2 3')).toBe(false);
    expect(compararEstado(['a'], '"A"')).toBe(true);
  });
});
