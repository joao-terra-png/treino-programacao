import { describe, expect, it } from 'vitest';
import { custoSOP, diferencaDaFuncao, layoutMapa, lerExpressao, lerFuncao, minimizarSOP, somaDeProdutos, tabelaDe } from './booleana';
import { avaliarCircuito, circuitoParaTexto, ErroCircuito, expressaoDe, lerCircuito, tabelaDoCircuito } from './circuito';
import { diferencaDeComportamento, fsmParaTexto, lerFsm, problemasDaFsm, simular } from './fsm';

/** Força bruta: menor soma de produtos (termos, depois literais) entre todos os subconjuntos de cubos. */
function minimoForcaBruta(n: number, uns: number[], dcs: number[]) {
  const cubos: string[] = [];
  const gera = (p: string) => (p.length === n ? cubos.push(p) : ['0', '1', '-'].forEach((c) => gera(p + c)));
  gera('');
  const cobre = (c: string, m: number) => [...c].every((ch, i) => ch === '-' || Number(ch) === ((m >> (n - 1 - i)) & 1));
  const validos = cubos.filter((c) => [...Array(1 << n).keys()].every((m) => !cobre(c, m) || uns.includes(m) || dcs.includes(m)));
  let melhor = [Infinity, Infinity];
  const rec = (i: number, esc: string[]) => {
    if (esc.length > melhor[0]!) return;
    if (uns.every((m) => esc.some((c) => cobre(c, m)))) {
      const l = esc.reduce((s, c) => s + [...c].filter((x) => x !== '-').length, 0);
      if (esc.length < melhor[0]! || (esc.length === melhor[0] && l < melhor[1]!)) melhor = [esc.length, l];
      return;
    }
    for (let j = i; j < validos.length; j++) rec(j + 1, [...esc, validos[j]!]);
  };
  rec(0, []);
  return melhor;
}

describe('álgebra booleana e Karnaugh', () => {
  it('lê expressões em várias notações', () => {
    const nomes = ['A', 'B', 'C'];
    const t = (s: string) => tabelaDe(lerExpressao(s), nomes).join('');
    expect(t("AB' + C")).toBe(t('A·~B + C'));
    expect(t('(A + B)(A\' + C)')).toBe('00111101'.split('').map((_, m) => {
      const a = (m >> 2) & 1, b = (m >> 1) & 1, c = m & 1;
      return Number((a | b) & ((1 - a) | c));
    }).join(''));
    expect(t('A ⊕ B')).toBe('00111100');
    expect(() => lerExpressao('A + (B')).toThrow(/parêntese/);
  });

  it('minimiza como a força bruta (3 variáveis, todas as funções)', () => {
    for (let f = 0; f < 256; f += 7) {
      const uns = [...Array(8).keys()].filter((m) => (f >> m) & 1);
      const r = minimizarSOP(3, uns, []);
      if (!uns.length) continue;
      expect([r.termos, r.literais]).toEqual(minimoForcaBruta(3, uns, []));
      // A expressão mínima tem a mesma tabela.
      expect(diferencaDaFuncao(lerExpressao(somaDeProdutos(r.melhor, ['A', 'B', 'C'])), { nomes: ['A', 'B', 'C'], uns, dcs: [] })).toBeNull();
    }
  });

  it('usa os don\'t cares (segmento a do display de 7 segmentos, BCD)', () => {
    const f = lerFuncao('m(0,2,3,5,6,7,8,9) d(10,11,12,13,14,15)');
    expect(f.nomes).toEqual(['A', 'B', 'C', 'D']);
    const r = minimizarSOP(4, f.uns, f.dcs);
    expect(somaDeProdutos(r.melhor, f.nomes)).toBe("A + C + BD + B'D'");
  });

  it('custo de uma soma de produtos', () => {
    expect(custoSOP(lerExpressao("AB' + C"))).toEqual({ termos: 2, literais: 3 });
    expect(custoSOP(lerExpressao('(A + B)C'))).toBeNull();
  });

  it('mapa de 4 variáveis em código Gray', () => {
    const l = layoutMapa(4);
    expect([0, 1, 2, 3].map((c) => l.celula(0, c))).toEqual([0, 1, 3, 2]);
    expect([0, 1, 2, 3].map((r) => l.celula(r, 0))).toEqual([0, 4, 12, 8]);
  });
});

describe('circuitos', () => {
  const xorComNand = 'entrada A\nentrada B\np1 = nand A B\np2 = nand A p1\np3 = nand B p1\np4 = nand p2 p3\nsaida S = p4';

  it('avalia e monta a tabela-verdade', () => {
    const c = lerCircuito(xorComNand);
    expect(tabelaDoCircuito(c, ['A', 'B'], ['S'])).toEqual({ S: [0, 1, 1, 0] });
    expect(expressaoDe(c, 'S')).toMatch(/A·B/);
  });

  it('volta igual do texto (com posições)', () => {
    const c = lerCircuito(xorComNand);
    expect(lerCircuito(circuitoParaTexto(c))).toEqual(c);
  });

  it('acusa pino solto, laço e nomes que não existem', () => {
    expect(() => avaliarCircuito(lerCircuito('entrada A\np1 = and A -\nsaida S = p1'), { A: 1 })).toThrow(/entrada 2 solta/);
    expect(() => avaliarCircuito(lerCircuito('entrada A\np1 = and A p2\np2 = not p1\nsaida S = p2'), { A: 1 })).toThrow(ErroCircuito);
    expect(() => lerCircuito('entrada A\nsaida S = x')).toThrow(/não existe/);
    expect(avaliarCircuito(lerCircuito('entrada A\np1 = and A -\nsaida S = p1'), { A: 1 }, true).get('S')).toBeNull();
  });
});

describe('máquinas de estados', () => {
  const detector11 = 'moore\nentradas 0 1\nestado A 0\nestado B 0\nestado C 1\ninicio A\nA 0 -> A\nA 1 -> B\nB 0 -> A\nB 1 -> C\nC 0 -> A\nC 1 -> C';

  it('simula', () => {
    expect(simular(lerFsm(detector11), ['1', '1', '1', '0']).saidas).toEqual(['0', '1', '1', '0']);
  });

  it('equivalência ignora nomes e estados a mais', () => {
    const outra = lerFsm('moore\nentradas 0 1\nestado X 0\nestado Y 0\nestado Z 1\nestado W 1\ninicio X\nX 0 -> X\nX 1 -> Y\nY 0 -> X\nY 1 -> Z\nZ 0 -> X\nZ 1 -> W\nW 0 -> X\nW 1 -> Z');
    expect(diferencaDeComportamento(lerFsm(detector11), outra)).toBeNull();
  });

  it('acha a menor sequência que diferencia', () => {
    const errada = lerFsm(detector11.replace('C 1 -> C', 'C 1 -> A'));
    expect(diferencaDeComportamento(lerFsm(detector11), errada)).toEqual({ entradas: ['1', '1', '1'], esperado: '1', obtido: '0' });
  });

  it('acusa transição faltando e volta igual do texto', () => {
    const m = lerFsm('mealy\nentradas 0 1\nestado A\nA 0 -> A / 0');
    expect(problemasDaFsm(m)).toEqual(['falta a transição de A com a entrada 1']);
    expect(lerFsm(fsmParaTexto(lerFsm(detector11)))).toEqual(lerFsm(detector11));
  });
});
