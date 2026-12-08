import { describe, expect, it } from 'vitest';
import { PILHA_ESTOURADA, resultadoCompilacao, resultadoExecucao, type CompilacaoCSharp } from './csharp-nucleo';

const aviso = { line: 3, col: 5, endLine: 3, endCol: 6, severity: 'warning' as const, message: 'variável não usada', id: 'CS0168' };

describe('runner de C#: montagem do resultado', () => {
  it('erro de compilação: some o diagnóstico sem posição (linha 0)', () => {
    const c: CompilacaoCSharp = {
      ok: false, compileMs: 12, stderr: 'erro',
      diagnostics: [
        { line: 2, col: 1, severity: 'error', message: 'falta ;' },
        { line: 0, col: 0, severity: 'error', message: 'sem Main' },
      ],
    };
    const r = resultadoCompilacao(c);
    expect(r.status).toBe('compile_error');
    expect(r.diagnostics).toEqual([{ line: 2, col: 1, severity: 'error', message: 'falta ;' }]);
  });

  it('exceção com linha conhecida vira um erro sublinhado nessa linha, junto com os avisos', () => {
    const c: CompilacaoCSharp = { ok: true, compileMs: 30, stderr: '', diagnostics: [aviso] };
    const r = resultadoExecucao(c, { status: 'runtime_error', timeMs: 2, line: 7, message: 'IndexOutOfRangeException: …' }, 'a\n', 'Exceção…', 5);
    expect(r.status).toBe('runtime_error');
    expect(r.timeMs).toBe(2);
    expect(r.diagnostics).toEqual([aviso, { line: 7, col: 1, severity: 'error', message: 'IndexOutOfRangeException: …' }]);
  });

  it('execução normal mantém só os avisos', () => {
    const c: CompilacaoCSharp = { ok: true, compileMs: 30, stderr: '', diagnostics: [aviso] };
    const r = resultadoExecucao(c, { status: 'ok', timeMs: 1, line: 0, message: null }, '42\n', '', 1);
    expect(r).toMatchObject({ status: 'ok', stdout: '42\n', diagnostics: [aviso], compileMs: 30 });
  });

  it('runtime morto (pilha estourada) vira runtime_error com a explicação, preservando a saída', () => {
    const c: CompilacaoCSharp = { ok: true, compileMs: 30, stderr: '', diagnostics: [] };
    const r = resultadoExecucao(c, null, 'antes\n', 'algo', 9);
    expect(r.status).toBe('runtime_error');
    expect(r.stdout).toBe('antes\n');
    expect(r.stderr).toBe(`algo\n${PILHA_ESTOURADA}`);
    expect(r.timeMs).toBe(9);
  });
});
