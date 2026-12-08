import { describe, expect, it } from 'vitest';
import { corrigir, type Executar } from './correcao';
import type { RunResult } from '../runners/types';

const ok = (stdout: string): RunResult => ({ status: 'ok', stdout, stderr: '', timeMs: 3 });

/** "Programa" falso: devolve o dobro do número da entrada. */
const dobro: Executar = async (_l, _c, stdin) => ok(`${Number(stdin) * 2}\n`);

const casos = [
  { entrada: '1', saida: '2', oculto: false },
  { entrada: '5', saida: '10', oculto: false },
  { entrada: '7', saida: '14', oculto: true },
];

describe('corrigir', () => {
  it('aceita quando todos os casos batem', async () => {
    const r = await corrigir(casos, '', 'python', dobro, 1000);
    expect(r.veredito).toBe('aceito');
    expect(r.casos.map((c) => c.veredito)).toEqual(['aceito', 'aceito', 'aceito']);
    expect(r.naoExecutados).toBe(0);
  });

  it('marca resposta errada com a diferença e continua nos outros casos', async () => {
    const r = await corrigir([...casos, { entrada: '2', saida: '5', oculto: true }], '', 'python', dobro, 1000);
    expect(r.veredito).toBe('resposta_errada');
    expect(r.casos).toHaveLength(4);
    expect(r.casos[3]!.diferenca).toEqual({ linha: 1, esperado: '5', obtido: '4' });
  });

  it('para no primeiro erro de compilação e guarda os diagnósticos', async () => {
    let chamadas = 0;
    const quebrado: Executar = async () => {
      chamadas++;
      return { status: 'compile_error', stdout: '', stderr: 'SyntaxError', timeMs: 0, diagnostics: [{ line: 2, col: 3, severity: 'error', message: 'x' }] };
    };
    const r = await corrigir(casos, '', 'python', quebrado, 1000);
    expect(r.veredito).toBe('compile_error');
    expect(chamadas).toBe(1);
    expect(r.naoExecutados).toBe(2);
    expect(r.diagnostics[0]!.line).toBe(2);
  });

  it('para no primeiro tempo esgotado', async () => {
    const lento: Executar = async (_l, _c, stdin) => (stdin === '5' ? { status: 'timeout', stdout: '', stderr: '', timeMs: 1000 } : ok('2'));
    const r = await corrigir(casos, '', 'python', lento, 1000);
    expect(r.veredito).toBe('timeout');
    expect(r.casos).toHaveLength(2);
    expect(r.timeMs).toBe(1000);
  });

  it('o veredito é o do primeiro caso que falhou', async () => {
    const misto: Executar = async (_l, _c, stdin) => (stdin === '1' ? ok('errado') : { status: 'runtime_error', stdout: '', stderr: 'ZeroDivisionError', timeMs: 1 });
    const r = await corrigir(casos, '', 'python', misto, 1000);
    expect(r.veredito).toBe('resposta_errada');
    expect(r.casos.map((c) => c.veredito)).toEqual(['resposta_errada', 'runtime_error', 'runtime_error']);
  });
});
