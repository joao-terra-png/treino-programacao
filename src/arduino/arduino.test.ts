import { describe, expect, it } from 'vitest';
import { acharPrototipos, semComentarios, sketchParaCpp } from './sketch';
import { lerRoteiro } from './roteiro';
import { FimDaSimulacao, MODO, numeroDoPino, Placa } from './placa';

describe('sketch → C++', () => {
  it('gera protótipos antes da primeira função, sem os valores padrão', () => {
    const codigo = 'const int LED = 13;\n\nvoid setup() { piscar(3); }\nvoid loop() {}\nint piscar(int vezes, int ms = 200) {\n  return vezes;\n}\n';
    const p = acharPrototipos(codigo);
    expect(p.prototipos).toEqual(['int piscar(int vezes, int ms);']);
    expect(p.linha).toBe(2);
    const cpp = sketchParaCpp(codigo);
    expect(cpp).toContain('const int LED = 13;\n\nint piscar(int vezes, int ms);\n#line 3 "sketch.ino"\nvoid setup()');
  });

  it('ignora comentários, strings, structs, inicializações e laços', () => {
    const codigo = [
      '#include <Servo.h>',
      '// void falsa() {',
      'struct Ponto { int x; };',
      'int v[] = { 1, 2 };',
      'const char *s = "void x() {";',
      'void setup() { for (int i = 0; i < 3; i++) { } }',
      'Ponto meio(Ponto a, Ponto b) { return a; }',
      'void loop() {}',
    ].join('\n');
    expect(acharPrototipos(codigo).prototipos).toEqual(['Ponto meio(Ponto a, Ponto b);']);
    expect(semComentarios('a /* b */ c // d\n"e"')).toBe('a         c     \n   ');
  });

  it('sem funções extras, só o include e o #line', () => {
    expect(sketchParaCpp('void setup() {}\nvoid loop() {}')).toBe('#include "Arduino.h"\n#line 1 "sketch.ino"\nvoid setup() {}\nvoid loop() {}');
  });
});

describe('roteiro de entradas', () => {
  it('lê tempos, pinos, serial e distância', () => {
    const r = lerRoteiro('duracao=8s; A0=700; 2500 D2=0\n2.6s D2=solto; 1000ms serial=42; 3s serial="a\\nb"; distancia=30');
    expect(r.duracaoMs).toBe(8000);
    expect(r.entradas).toEqual([
      { t: 0, alvo: 'A0', valor: 700 },
      { t: 0, alvo: 'distancia', valor: 30 },
      { t: 1000, alvo: 'serial', valor: '42\n' },
      { t: 2500, alvo: 'D2', valor: 0 },
      { t: 2600, alvo: 'D2', valor: '' },
      { t: 3000, alvo: 'serial', valor: 'a\nb' },
    ]);
  });

  it('explica o erro', () => {
    expect(() => lerRoteiro('2500 D20=1')).toThrow(/pino desconhecido/);
    expect(() => lerRoteiro('apertar o botão')).toThrow(/não entendi/);
    expect(lerRoteiro('D2=HIGH; D3=LOW').entradas.map((e) => e.valor)).toEqual([1, 0]);
  });
});

/** Chama os imports como o Arduino.h chamaria. */
function placa(opcoes = {}) {
  const p = new Placa(opcoes);
  const imp = p.imports() as Record<string, (...a: number[]) => number>;
  return { p, imp };
}

describe('placa', () => {
  it('registra as mudanças de nível e o PWM', () => {
    const { p, imp } = placa();
    imp.pinMode!(13, MODO.OUTPUT);
    imp.digitalWrite!(13, 1);
    imp.digitalWrite!(13, 1);
    imp.delay!(500);
    imp.digitalWrite!(13, 0);
    imp.analogWrite!(13, 100);
    imp.analogWrite!(13, 255);
    expect(p.eventos.map((e) => [e.tipo, 'pino' in e ? e.pino : -1, e.v])).toEqual([
      ['pino', 13, 1], ['pino', 13, 0], ['pwm', 13, 100], ['pino', 13, 1],
    ]);
    expect(p.eventos[1]!.t).toBeCloseTo(500.008, 2);
  });

  it('pull-up, botão e roteiro chegando no meio de um delay', () => {
    const { p, imp } = placa({ duracaoMs: 1000, entradas: [{ t: 300, alvo: 'D2', valor: 0 }] });
    imp.pinMode!(2, MODO.INPUT_PULLUP);
    expect(imp.digitalRead!(2)).toBe(1);
    imp.delay!(500);
    expect(imp.digitalRead!(2)).toBe(0);
    expect(p.eventos[0]).toMatchObject({ t: 300, tipo: 'pino', pino: 2, v: 0, entrada: true });
    p.botao(2, false);
    expect(imp.digitalRead!(2)).toBe(1);
    imp.pinMode!(3, MODO.INPUT);
    p.botao(3, true);
    expect(imp.digitalRead!(3)).toBe(1);
    expect(() => imp.delay!(600)).toThrow(FimDaSimulacao);
  });

  it('interrupção na borda de descida chama a rotina', () => {
    const { p, imp } = placa({ entradas: [{ t: 10, alvo: 'D2', valor: 0 }, { t: 20, alvo: 'D2', valor: 1 }] });
    const chamadas: number[] = [];
    p.ligar({ exports: { memory: new WebAssembly.Memory({ initial: 1 }), chamarInterrupcao: (f: number) => chamadas.push(f) } } as unknown as WebAssembly.Instance);
    imp.pinMode!(2, MODO.INPUT_PULLUP);
    imp.attachInterrupt!(0, 7, 2);
    imp.delay!(30);
    expect(chamadas).toEqual([7]);
  });

  it('analógico, ultrassom, servo, tom e LCD', () => {
    const { p, imp } = placa({ entradas: [{ t: 0, alvo: 'A0', valor: 700 }, { t: 0, alvo: 'distancia', valor: 30 }] });
    imp.delay!(1);
    expect(imp.analogRead!(14)).toBe(700);
    expect(imp.analogRead!(0)).toBe(700);
    expect(imp.pulseIn!(6, 1, 1000000)).toBe(1740);
    imp.servo!(9, 45);
    imp.tone!(8, 440, 100);
    imp.delay!(200);
    expect(p.tons.get(8)).toBe(0);
    const mem = new WebAssembly.Memory({ initial: 1 });
    new Uint8Array(mem.buffer).set(new TextEncoder().encode('Oi'), 0);
    p.ligar({ exports: { memory: mem } } as unknown as WebAssembly.Instance);
    imp.lcd!(1, 16, 2);
    imp.lcd!(3, 14, 1);
    imp.lcdTexto!(0, 2);
    expect(p.lcd.linhas[1]).toBe(' '.repeat(14) + 'Oi');
    expect(p.eventos.filter((e) => e.tipo === 'lcd').at(-1)!.v).toBe(' '.repeat(16) + '\n' + ' '.repeat(14) + 'Oi');
    expect(p.eventos.filter((e) => e.tipo === 'tom').map((e) => e.v)).toEqual([440, 0]);
  });

  it('serial de entrada é lido caractere a caractere', () => {
    const { imp } = placa({ entradas: [{ t: 5, alvo: 'serial', valor: 'ok\n' }] });
    expect(imp.serialAvailable!()).toBe(0);
    imp.delay!(10);
    expect(imp.serialAvailable!()).toBe(3);
    expect([imp.serialRead!(), imp.serialPeek!(), imp.serialRead!(), imp.serialRead!(), imp.serialRead!()]).toEqual([111, 107, 107, 10, -1]);
  });

  it('nomes de pinos', () => {
    expect([numeroDoPino('D13'), numeroDoPino('2'), numeroDoPino('A5'), numeroDoPino('D14'), numeroDoPino('A6')]).toEqual([13, 2, 19, null, null]);
  });
});

import { compararExecucoes, corrigirArduino, linhaDoTempo } from './correcao';
import { instantaneoNoTempo, serialAte } from './estado';
import { lerComponentes, temperaturaParaAnalogico } from './componentes';
import type { Evento } from './placa';
import type { RunResult } from '../runners/types';

const exec = (eventos: Evento[], stdout = ''): RunResult => ({ status: 'ok', stdout, stderr: '', timeMs: 1, arduino: { eventos, duracaoMs: 3000, cortado: false } });
const pisca = (meio: number, n = 4): Evento[] => Array.from({ length: n }, (_, i) => ({ t: i * meio, tipo: 'pino', pino: 13, v: i % 2 ? 0 : 1 }) as Evento);

describe('correção arduino', () => {
  it('aceita diferenças pequenas de tempo e explica a primeira diferença', () => {
    const certo = exec(pisca(500));
    const quase = exec(pisca(500).map((e) => ({ ...e, t: e.t + 1 })));
    expect(compararExecucoes('pinos', certo, quase).iguais).toBe(true);
    const lento = compararExecucoes('pinos', certo, exec(pisca(1000)));
    expect(lento.motivo).toBe('D13: esperava LOW em 500 ms, veio em 1000 ms');
    expect(compararExecucoes('pinos', certo, exec(pisca(500, 2))).motivo).toBe('D13: esperava HIGH em 1000 ms, mas não mudou mais (2 mudanças no total)');
    expect(compararExecucoes('D13', certo, exec([...pisca(500), { t: 10, tipo: 'pino', pino: 12, v: 1 }])).iguais).toBe(true);
    expect(compararExecucoes('pinos', certo, exec([...pisca(500), { t: 10, tipo: 'pino', pino: 12, v: 1 }])).motivo).toBe('D12: mudou para HIGH em 10 ms, e não deveria mudar mais');
  });

  it('serial por linhas, sem contar \\r e espaços no fim', () => {
    expect(compararExecucoes('serial', exec([], 'a\r\nb\r\n'), exec([], 'a  \nb')).iguais).toBe(true);
    expect(compararExecucoes('serial', exec([], 'a\nb\n'), exec([], 'a\nc\n')).motivo).toBe('serial: na linha 2 esperava "b", veio "c"');
  });

  it('servo, tom e LCD viram linhas do tempo legíveis', () => {
    const ev: Evento[] = [{ t: 0, tipo: 'servo', pino: 9, v: 90 }, { t: 5, tipo: 'tom', pino: 8, v: 440 }, { t: 6, tipo: 'lcd', v: 'Oi\n' }];
    expect(linhaDoTempo(ev, 'servo')[0]!.v).toBe('D9 em 90°');
    expect(linhaDoTempo(ev, 'tom')[0]!.v).toBe('D8 tocando 440 Hz');
    expect(linhaDoTempo(ev, 'lcd')[0]!.v).toBe('[Oi] []');
    // clear() + reescrever a mesma tela = nenhuma mudança visível
    const lcd: Evento[] = [{ t: 0, tipo: 'lcd', v: 'A\n' }, { t: 1000, tipo: 'lcd', v: '\n' }, { t: 1001.5, tipo: 'lcd', v: 'A\n' }, { t: 2000, tipo: 'lcd', v: 'B\n' }];
    expect(linhaDoTempo(lcd, 'lcd').map((m) => [m.t, m.v])).toEqual([[0, '[A] []'], [2000, '[B] []']]);
  });

  it('roda os cenários do aluno, depois os da solução, e esconde os ocultos fora do envio', async () => {
    const chamadas: string[] = [];
    const rodar = async (codigo: string, roteiro: string) => { chamadas.push(`${codigo}|${roteiro}`); return exec(pisca(codigo === 'sol' ? 500 : 1000)); };
    const ex = { cenarios: [{ roteiro: 'A0=1' }, { roteiro: 'A0=2', oculto: true }], solucao: { arduino: 'sol' } };
    const r = await corrigirArduino(ex, 'aluno', rodar, false);
    expect(chamadas).toEqual(['aluno|A0=1', 'sol|A0=1']);
    expect(r.veredito).toBe('resposta_errada');
    expect(r.casos[0]!.stderr).toContain('D13');
    chamadas.length = 0;
    expect((await corrigirArduino(ex, 'sol', rodar, true)).veredito).toBe('aceito');
    expect(chamadas).toEqual(['sol|A0=1', 'sol|A0=2', 'sol|A0=1', 'sol|A0=2']);
  });
});

describe('estado e componentes', () => {
  it('refaz o instante a partir dos eventos', () => {
    const ev = ([...pisca(500), { t: 600, tipo: 'pwm', pino: 9, v: 200 }, { t: 700, tipo: 'serial', v: 'oi\n' }, { t: 800, tipo: 'lcd', v: 'A\nB' }] as Evento[]).sort((a, b) => a.t - b.t);
    const s = instantaneoNoTempo(ev, 750);
    expect(s.niveis[13]).toBe(0);
    expect(s.pwm[9]).toBe(200);
    expect(s.lcd).toBeNull();
    expect(instantaneoNoTempo(ev, 900).lcd).toEqual(['A', 'B']);
    expect(serialAte(ev, 650)).toBe('');
    expect(serialAte(ev, 700)).toBe('oi\n');
  });

  it('lê a lista de componentes', () => {
    const cs = lerComponentes('led D13 verde; botao D2\nlcd; pot A0');
    expect(cs.map((c) => [c.tipo, c.pinos, c.cor])).toEqual([['led', [13], 'verde'], ['botao', [2], undefined], ['lcd', [12, 11, 5, 4, 3, 2], undefined], ['pot', [14], undefined]]);
    expect(() => lerComponentes('pot D3')).toThrow(/A0–A5/);
    expect(() => lerComponentes('rgb D9 D10')).toThrow(/3 pinos/);
    expect(() => lerComponentes('motorzinho D3')).toThrow(/desconhecido/);
    expect(temperaturaParaAnalogico(25)).toBe(51);
  });
});

import { lerPlotter } from './MonitorSerial';

describe('plotter', () => {
  it('lê séries com e sem nome e ignora a linha incompleta', () => {
    const s = lerPlotter('temp:20 luz:5\r\ntemp:21 luz:7\nlixo\n22 9\n23');
    expect(s.map((x) => x.nome)).toEqual(['temp', 'luz']);
    expect(s[0]!.pontos.filter((v) => !Number.isNaN(v))).toEqual([20, 21, 22]);
    expect(s[1]!.pontos.filter((v) => !Number.isNaN(v))).toEqual([5, 7, 9]);
  });
});
