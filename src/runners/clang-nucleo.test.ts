import { describe, expect, it } from 'vitest';
import { CLANG_VERSION, explicarLigacao } from './clang-nucleo';

const pkg = Object.values(import.meta.glob<{ devDependencies: Record<string, string> }>('/package.json', { eager: true, import: 'default' }))[0]!;

describe('clang', () => {
  // O navegador baixa o clang do jsDelivr nesta versão; o validador usa o pacote npm. Têm de ser iguais
  // para o validador conferir as soluções com o mesmo compilador que o aluno usa.
  it('a versão do runner é a mesma do @yowasp/clang do package.json', () => {
    expect(pkg.devDependencies['@yowasp/clang']).toBe(CLANG_VERSION);
  });
});

describe('explicarLigacao', () => {
  it('traduz símbolo indefinido e duplicado', () => {
    const s = explicarLigacao('wasm-ld: error: /tmp/main-a6b4e4.o: undefined symbol: fila_criar\nwasm-ld: error: duplicate symbol: soma\n');
    expect(s).toContain('"fila_criar" foi declarada mas não definida');
    expect(s).toContain('"soma" foi definida em mais de um arquivo');
    expect(explicarLigacao('main.c:3:1: error: x')).toBe('main.c:3:1: error: x');
  });
});
