import { describe, expect, it } from 'vitest';
import { lerCircuitoEletrico, lerValor, textoDoCircuito, valorCurto, formatar, cursor } from './circuito';
import { resolverDC, simularAte } from './mna';
import { corrigirMedidas, lerPedido, medir, campoEletronica } from './medidas';
import { coresDoValor, valorDasCores, comercialAcima } from './cores';
import { furosLigados, ligados } from './protoboard';

const med = (texto: string, medida: string) => medir(lerCircuitoEletrico(texto), lerPedido(medida));
const perto = (v: number, esperado: number, rel = 1e-3) => expect(Math.abs(v - esperado)).toBeLessThanOrEqual(Math.abs(esperado) * rel + 1e-9);

// Fonte em 0,0–0,4 (+ em cima), terra embaixo; o resto liga em cima (y = 0) e volta por baixo (y = 4).
const LED = `
V V1 0,0 0,4 5
G 0,4
R R1 0,0 4,0 220
D LED1 4,0 4,4 vermelho
W 4,4 0,4
`;

describe('valores', () => {
  it('lê os prefixos e o estilo 4k7', () => {
    expect(lerValor('4k7')).toBe(4700);
    expect(lerValor('100u')).toBeCloseTo(1e-4);
    expect(lerValor('2,2 kΩ')).toBe(2200);
    expect(lerValor('10µF')).toBeCloseTo(1e-5);
    expect(lerValor('1M')).toBe(1e6);
    expect(lerValor('abc')).toBeNull();
    expect(valorCurto(4700)).toBe('4.7k');
    expect(valorCurto(1e-4)).toBe('100u');
    expect(formatar(0.013636, 'A')).toBe('13,6 mA');
    expect(formatar(2200, 'Ω')).toBe('2,2 kΩ');
  });
  it('lê e escreve o texto de volta', () => {
    const t = 'V V1 0,0 0,4 9\nF F1 2,0 2,4 5 1k 25\nR R1 0,0 4,0 4.7k\nC C1 1,1 1,3 100u 5\nD LED1 4,0 4,4 verde\nS S1 5,0 7,0 aberta\nP P1 8,0 12,0 10k 0.3\nQ Q1 9,9 50\nN Vout 4,0\nG 0,4\nW 4,4 0,4\n';
    expect(textoDoCircuito(lerCircuitoEletrico(t))).toBe(t);
  });
  it('explica os erros com a linha', () => {
    expect(() => lerCircuitoEletrico('R R1 0,0 4,0')).toThrow(/linha 1: falta o valor/);
    expect(() => lerCircuitoEletrico('R R1 0,0 4,0 10\nR R1 1,1 2,2 5')).toThrow(/linha 2: o nome "R1" já foi usado/);
    expect(() => lerCircuitoEletrico('X 1')).toThrow(/desconhecida/);
    expect(() => lerCircuitoEletrico('P P1 0,0 3,0 10k')).toThrow(/par/);
  });
  it('põe o cursor do potenciômetro à direita de a → b', () => {
    expect(cursor({ a: { x: 0, y: 0 }, b: { x: 4, y: 0 } })).toEqual({ x: 2, y: 2 });
    expect(cursor({ a: { x: 0, y: 0 }, b: { x: 0, y: 4 } })).toEqual({ x: -2, y: 2 });
  });
});

describe('análise DC (contas à mão)', () => {
  it('lei de Ohm: 5 V em 1 kΩ dá 5 mA', () => {
    const t = 'V V1 0,0 0,4 5\nG 0,4\nR R1 0,0 0,4 1k';
    perto(med(t, 'I(R1)'), 0.005);
    perto(med(t, 'I(V1)'), 0.005);
    perto(med(t, 'P(R1) mW'), 25);
  });
  it('divisor de tensão e resistores em série e paralelo', () => {
    const t = 'V V1 0,0 0,8 12\nG 0,8\nR R1 0,0 0,4 1k\nR R2 0,4 0,8 2k\nN Vout 0,4\nR R3 0,4 4,4 2k\nW 4,4 4,8\nW 4,8 0,8';
    // R2 // R3 = 1 kΩ → Vout = 12 · 1/(1 + 1) = 6 V
    perto(med(t, 'V(Vout)'), 6);
    perto(med(t, 'I(R1) mA'), 6);
    perto(med(t, 'I(R3) mA'), 3);
  });
  it('LED vermelho com 220 Ω: (5 − 1,8)/220', () => {
    perto(med(LED, 'I(LED1)'), (5 - 1.8) / 220);
    perto(med(LED, 'V(LED1)'), 1.8, 1e-2);
  });
  it('LED ao contrário não conduz', () => {
    expect(Math.abs(med(LED.replace('D LED1 4,0 4,4', 'D LED1 4,4 4,0'), 'I(LED1)'))).toBeLessThan(1e-6);
  });
  it('chave aberta corta a corrente', () => {
    const t = 'V V1 0,0 0,4 5\nG 0,4\nS S1 0,0 4,0 aberta\nR R1 4,0 4,4 100\nW 4,4 0,4';
    expect(Math.abs(med(t, 'I(R1)'))).toBeLessThan(1e-9);
    perto(med(t.replace('aberta', 'fechada'), 'I(R1)'), 0.05);
  });
  it('potenciômetro como divisor', () => {
    const t = 'V V1 0,0 0,4 10\nG 0,4\nP P1 0,0 4,0 10k 0.25\nW 4,0 4,4\nW 4,4 0,4\nN Cur 2,2';
    // cursor a 25% de a: 2,5 kΩ acima e 7,5 kΩ até o terra → 7,5 V
    perto(med(t, 'V(Cur)'), 7.5);
  });
  it('transistor como chave: saturado com base forte, cortado sem base', () => {
    // 5 V → R1 (1 kΩ) → coletor; base por 10 kΩ ligada em 5 V; emissor no terra.
    const t = 'V V1 0,0 0,10 5\nG 0,10\nR R1 0,0 6,0 1k\nW 6,0 6,2\nQ Q1 4,4\nW 6,6 6,10\nW 6,10 0,10\nR RB 0,0 0,4 10k\nW 0,4 4,4';
    // Ib = (5 − 0,7)/10k = 0,43 mA; β·Ib = 43 mA > (5 − 0,2)/1k = 4,8 mA → saturado
    perto(med(t, 'V(Q1)'), 0.2, 1e-2);
    perto(med(t, 'I(Q1) mA'), 4.8, 1e-2);
    perto(med(t, 'Ib(Q1) mA'), 0.43, 1e-2);
    // Base com 1 MΩ: Ib = 4,3 µA, Ic = 0,43 mA (ativo)
    perto(med(t.replace('RB 0,0 0,4 10k', 'RB 0,0 0,4 1M'), 'I(Q1) mA'), 0.43, 1e-2);
    // Sem base: corte
    expect(Math.abs(med(t.replace('W 0,4 4,4', ''), 'I(Q1)'))).toBeLessThan(1e-6);
  });
  it('diodo retificador: 0,7 V', () => {
    const t = 'V V1 0,0 0,4 5\nG 0,4\nD D1 0,0 4,0\nR R1 4,0 4,4 1k\nW 4,4 0,4';
    perto(med(t, 'I(R1) mA'), 4.3, 1e-2);
  });
  it('avisa curto-circuito e LED queimando', () => {
    expect(resolverDC(lerCircuitoEletrico('V V1 0,0 0,4 5\nG 0,4\nW 0,0 0,4')).avisos[0]).toMatch(/Curto-circuito na fonte V1/);
    expect(resolverDC(lerCircuitoEletrico(LED.replace('220', '47'))).avisos.join()).toMatch(/LED1 com .* queimaria/);
  });
  it('fontes em paralelo sem resistência: sem solução', () => {
    expect(() => resolverDC(lerCircuitoEletrico('V V1 0,0 0,4 5\nV V2 0,0 0,4 3\nG 0,4'))).toThrow(/não tem solução/);
  });
  it('partes soltas não travam a conta', () => {
    const s = resolverDC(lerCircuitoEletrico('V V1 0,0 0,4 5\nG 0,4\nR R1 0,0 0,4 1k\nR R2 10,0 14,0 1k'));
    expect(s.medidas[3]!.i).toBe(0);
  });
});

describe('transiente', () => {
  const RC = 'V V1 0,0 0,4 5\nG 0,4\nR R1 0,0 4,0 1k\nC C1 4,0 4,4 1m\nW 4,4 0,4';
  it('carga RC: 63% em uma constante de tempo', () => {
    perto(med(RC, 'V(C1)@1s'), 5 * (1 - Math.exp(-1)), 2e-3);
    perto(med(RC, 'V(C1)@3s'), 5 * (1 - Math.exp(-3)), 2e-3);
    // Regime permanente: capacitor aberto, carregado com a fonte
    perto(med(RC, 'V(C1)'), 5);
  });
  it('descarga com tensão inicial', () => {
    const t = 'G 0,4\nR R1 0,0 0,4 1k\nC C1 0,0 4,0 1m 5\nW 4,0 4,4\nW 4,4 0,4';
    perto(med(t, 'V(C1)@1s'), 5 * Math.exp(-1), 2e-3);
  });
  it('indutor RL: a corrente sobe até V/R', () => {
    const t = 'V V1 0,0 0,4 10\nG 0,4\nR R1 0,0 4,0 100\nL L1 4,0 4,4 1\nW 4,4 0,4';
    perto(med(t, 'I(L1)@10ms'), 0.1 * (1 - Math.exp(-1)), 3e-3);
    perto(med(t, 'I(L1)'), 0.1);
  });
  it('PWM: a média é ciclo × amplitude', () => {
    const t = 'F F1 0,0 0,4 5 1k 25\nG 0,4\nR R1 0,0 4,0 1k\nW 4,0 4,4\nW 4,4 0,4';
    perto(med(t, 'Vmed(F1)'), 1.25, 1e-2);
    perto(med(t, 'Imed(R1) mA'), 1.25, 1e-2);
  });
  it('simula até t com o passo pedido', () => {
    expect(simularAte(lerCircuitoEletrico(RC), 0.5).t).toBeCloseTo(0.5);
  });
});

describe('correção "medidas"', () => {
  const ex = {
    pecas: 'V1 LED1',
    medidas: [{ medida: 'I(LED1) mA', min: 10, max: 15 }],
    solucao: { circuito: LED.replace('220', '270') },
  };
  it('aceita quando a medida cai na faixa', () => {
    expect(corrigirMedidas(ex, LED.replace('220', '270')).veredito).toBe('aceito');
  });
  it('recusa fora da faixa e mostra o que mediu', () => {
    const r = corrigirMedidas(ex, LED.replace('220', '150'));
    expect(r.veredito).toBe('resposta_errada');
    expect(r.casos[0]!.obtido).toBe('21,33 mA');
    expect(r.casos[0]!.esperado).toBe('de 10 mA a 15 mA');
  });
  it('não deixa trocar as peças do enunciado', () => {
    const r = corrigirMedidas(ex, LED.replace('V V1 0,0 0,4 5', 'V V1 0,0 0,4 3'));
    expect(r.veredito).toBe('resposta_errada');
    expect(r.casos[0]!.stderr).toMatch(/V1 \(fonte de 5 V\)/);
  });
  it('erro no texto vira erro de compilação', () => {
    expect(corrigirMedidas(ex, 'R R1').veredito).toBe('compile_error');
  });
});

describe('cores e protoboard', () => {
  it('lê as faixas', () => {
    expect(valorDasCores(['marrom', 'preto', 'vermelho', 'dourado'])).toEqual({ ohms: 1000, tolerancia: 5 });
    expect(valorDasCores(['amarelo', 'violeta', 'vermelho', 'ouro']).ohms).toBe(4700);
    expect(valorDasCores(['vermelho', 'vermelho', 'preto', 'preto', 'marrom'])).toEqual({ ohms: 220, tolerancia: 1 });
    expect(valorDasCores(['laranja', 'laranja', 'ouro', 'ouro']).ohms).toBeCloseTo(3.3);
  });
  it('escreve as faixas de um valor', () => {
    expect(coresDoValor(4700)).toEqual(['amarelo', 'violeta', 'vermelho', 'ouro']);
    expect(coresDoValor(220, 5)).toEqual(['vermelho', 'vermelho', 'preto', 'preto', 'marrom']);
    expect(coresDoValor(10)).toEqual(['marrom', 'preto', 'preto', 'ouro']);
    expect(() => coresDoValor(4567)).toThrow();
  });
  it('acha o valor comercial acima', () => {
    expect(comercialAcima(145.45)).toBe(150);
    expect(comercialAcima(330)).toBe(330);
    expect(comercialAcima(9100)).toBe(10000);
  });
  it('liga as colunas de 5 e as trilhas', () => {
    expect(ligados('a5', 'e5')).toBe(true);
    expect(ligados('e5', 'f5')).toBe(false);
    expect(ligados('a5', 'a6')).toBe(false);
    expect(ligados('S+1', 'S+30')).toBe(true);
    expect(ligados('S+1', 'S-1')).toBe(false);
    expect(furosLigados('c3')).toEqual(['a3', 'b3', 'c3', 'd3', 'e3']);
  });
  it('campos dos simuladores', () => {
    const m = new Map();
    expect(campoEletronica({ simulador: 'cores', entrada: 'marrom preto laranja ouro' }, 'resistencia kΩ', m)).toEqual(['10']);
    expect(campoEletronica({ simulador: 'cores', entrada: '4k7' }, 'cores', m)).toEqual(['amarelo', 'violeta', 'vermelho', 'ouro']);
    expect(campoEletronica({ simulador: 'protoboard' }, 'ligados a1 b1', m)).toEqual(['sim']);
    expect(Number(campoEletronica({ simulador: 'circuito', entrada: LED }, 'I(LED1) mA', new Map())[0])).toBeCloseTo(3.2 / 220 * 1000, 1);
  });
});
