import { describe, expect, it } from 'vitest';
import { explainWasmTrap, parseClangDiagnostics, trapFunction } from './diagnostics';

describe('parseClangDiagnostics', () => {
  it('lê erros e avisos do arquivo do aluno e ignora notas e contexto', () => {
    const saida = [
      'main.c:4:15: error: expected \';\' at end of declaration',
      '    4 |     int x = 10',
      '      |               ^',
      'main.c:2:5: warning: unused variable \'y\' [-Wunused-variable]',
      'main.c:1:1: note: previous declaration is here',
      '/usr/include/stdio.h:10:1: error: algo em outro arquivo',
      '2 errors generated.',
    ].join('\n');
    expect(parseClangDiagnostics(saida, 'main.c')).toEqual([
      { line: 4, col: 15, severity: 'error', message: "expected ';' at end of declaration" },
      { line: 2, col: 5, severity: 'warning', message: "unused variable 'y' [-Wunused-variable]" },
    ]);
  });

  it('trata "fatal error" como erro e aceita main.cpp', () => {
    expect(parseClangDiagnostics("main.cpp:1:10: fatal error: 'x.h' file not found", 'main.cpp')).toEqual([
      { line: 1, col: 10, severity: 'error', message: "'x.h' file not found" },
    ]);
  });

  it('não confunde main.c com main.cpp', () => {
    expect(parseClangDiagnostics('main.cpp:1:1: error: x', 'main.c')).toEqual([]);
  });
});

describe('explainWasmTrap', () => {
  it('traduz os traps mais comuns', () => {
    expect(explainWasmTrap('unreachable')).toMatch(/ponteiro nulo/);
    expect(explainWasmTrap('Maximum call stack size exceeded')).toMatch(/Estouro de pilha/);
    expect(explainWasmTrap('too much recursion')).toMatch(/Estouro de pilha/);
    expect(explainWasmTrap('memory access out of bounds')).toMatch(/memória/);
    expect(explainWasmTrap('xyz')).toMatch(/xyz/);
  });
});

describe('trapFunction', () => {
  it('acha a função do aluno na pilha do Chrome e do Firefox', () => {
    const chrome = 'RuntimeError: unreachable\n    at soma (wasm://wasm/00a1:wasm-function[5]:0x1f3)\n    at __original_main (wasm://wasm/00a1:wasm-function[6]:0x2a0)';
    expect(trapFunction(chrome)).toBe('soma');
    const firefox = '__original_main@wasm://wasm/00a1:wasm-function[6]:0x2a0\n_start@wasm://wasm/00a1:wasm-function[7]:0x300';
    expect(trapFunction(firefox)).toBe('main');
    expect(trapFunction(undefined)).toBeNull();
  });
});
