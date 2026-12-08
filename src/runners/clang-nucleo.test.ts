import { describe, expect, it } from 'vitest';
import { CLANG_VERSION } from './clang-nucleo';

const pkg = Object.values(import.meta.glob<{ devDependencies: Record<string, string> }>('/package.json', { eager: true, import: 'default' }))[0]!;

describe('clang', () => {
  // O navegador baixa o clang do jsDelivr nesta versão; o validador usa o pacote npm. Têm de ser iguais
  // para o validador conferir as soluções com o mesmo compilador que o aluno usa.
  it('a versão do runner é a mesma do @yowasp/clang do package.json', () => {
    expect(pkg.devDependencies['@yowasp/clang']).toBe(CLANG_VERSION);
  });
});
