import { describe, expect, it } from 'vitest';
import { classificar, equivalentes, montarTabelaVerdade, type TabelaVerdade } from './tabela-verdade';
import { montarTesteDeMesa, valorCorreto, type TesteDeMesa } from './teste-de-mesa';

const VF = (b: boolean) => (b ? 'V' : 'F');

describe('tabela-verdade', () => {
  it('colunas na ordem das subexpressões e linhas começando com tudo V', () => {
    const t = montarTabelaVerdade('p e (q ou nao p)') as TabelaVerdade;
    expect(t.variaveis).toEqual(['p', 'q']);
    expect(t.colunas).toEqual(['nao p', 'q ou nao p', 'p e (q ou nao p)']);
    expect(t.linhas.map((l) => l.variaveis.map(VF).join(''))).toEqual(['VV', 'VF', 'FV', 'FF']);
    expect(t.linhas.map((l) => VF(l.colunas.at(-1)!)).join('')).toBe('VFFF');
  });

  it('condicional e bicondicional', () => {
    const imp = montarTabelaVerdade('p -> q') as TabelaVerdade;
    expect(imp.linhas.map((l) => VF(l.colunas[0]!)).join('')).toBe('VFVV');
    const bi = montarTabelaVerdade('p <-> q') as TabelaVerdade;
    expect(bi.linhas.map((l) => VF(l.colunas[0]!)).join('')).toBe('VFFV');
  });

  it('tautologia, contradição, contingência e equivalências (De Morgan)', () => {
    expect(classificar(montarTabelaVerdade('p ou nao p') as TabelaVerdade)).toBe('tautologia');
    expect(classificar(montarTabelaVerdade('p e nao p') as TabelaVerdade)).toBe('contradicao');
    expect(classificar(montarTabelaVerdade('p e q') as TabelaVerdade)).toBe('contingencia');
    expect(equivalentes('nao (p e q)', 'nao p ou nao q')).toBe(true);
    expect(equivalentes('nao (p ou q)', 'nao p ou nao q')).toBe(false);
    expect(equivalentes('p -> q', 'nao p ou q')).toBe(true);
  });

  it('erros claros', () => {
    expect(montarTabelaVerdade('p e')).toMatchObject({ erro: expect.stringContaining('terminou') });
    expect(montarTabelaVerdade('p e x > 3')).toMatchObject({ erro: expect.stringContaining('não é lógico') });
    expect(montarTabelaVerdade('a e b e c e d e e2 e f')).toMatchObject({ erro: expect.stringContaining('no máximo') });
  });
});

describe('teste de mesa', () => {
  const prog = 'algoritmo "soma"\nvar\n  n, i, s: inteiro\ninicio\n  leia(n)\n  s <- 0\n  i <- 1\n  enquanto i <= n faca\n    s <- s + i\n    i <- i + 1\n  fimenquanto\n  escreval(s)\nfimalgoritmo';

  it('uma linha por mudança, condição e saída', () => {
    const t = montarTesteDeMesa(prog, '2') as TesteDeMesa;
    expect(t.colunas).toEqual(['n', 'i', 's', 'condição', 'saída']);
    expect(t.linhas.map((l) => `${l.coluna}=${l.valor}`)).toEqual([
      'n=2', 's=0', 'i=1', 'condição=V', 's=1', 'i=2', 'condição=V', 's=3', 'i=3', 'condição=F', 'saída=3',
    ]);
    expect(t.linhas[3]).toMatchObject({ linha: 8, comando: 'i <= n' });
  });

  it('colunas escolhidas', () => {
    const t = montarTesteDeMesa(prog, '2', ['s']) as TesteDeMesa;
    expect(t.linhas.map((l) => l.valor)).toEqual(['0', '1', '3']);
    expect(montarTesteDeMesa(prog, '2', ['x'])).toMatchObject({ erro: expect.stringContaining('"x"') });
  });

  it('compara respostas com tolerância', () => {
    expect(valorCorreto('V', 'verdadeiro')).toBe(true);
    expect(valorCorreto('F', 'f')).toBe(true);
    expect(valorCorreto('"Ana"', 'Ana')).toBe(true);
    expect(valorCorreto('3.0', '3')).toBe(true);
    expect(valorCorreto('2.5', '2,5')).toBe(true);
    expect(valorCorreto('3', '4')).toBe(false);
    expect(valorCorreto('V', 'F')).toBe(false);
  });
});
