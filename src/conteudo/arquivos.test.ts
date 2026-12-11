import { describe, expect, it } from 'vitest';
import { comProntosOriginais, ehPacote, juntarArquivos, problemasDoPacote, separarArquivos } from './arquivos';

const pacote = [
  '// ===== arquivo: pilha.h (pronto) =====',
  'int topo(void);',
  '',
  '// ===== arquivo: main.c =====',
  '#include "pilha.h"',
  '',
  'int main(void) { return 0; }',
].join('\n');

describe('pacotes de arquivos', () => {
  it('separa e junta de volta sem mudar nada', () => {
    const a = separarArquivos(pacote)!;
    expect(a).toEqual([
      { nome: 'pilha.h', texto: 'int topo(void);', pronto: true },
      { nome: 'main.c', texto: '#include "pilha.h"\n\nint main(void) { return 0; }' },
    ]);
    expect(juntarArquivos(a)).toBe(pacote);
  });

  it('texto comum não é pacote', () => {
    expect(ehPacote('int main() {}\n// ===== arquivo: x.c =====')).toBe(false);
    expect(separarArquivos('print(1)')).toBeNull();
    expect(ehPacote('// ===== arquivo: x.c =====')).toBe(true);
  });

  it('acha nomes repetidos e extensões erradas', () => {
    const p = problemasDoPacote([{ nome: 'a.c', texto: '' }, { nome: 'a.c', texto: '' }, { nome: 'b.py', texto: '' }], ['.c', '.h']);
    expect(p).toEqual(['arquivo repetido: a.c', 'b.py: use .c, .h']);
  });

  it('troca os arquivos prontos pelos originais', () => {
    const editado = pacote.replace('int topo(void);', 'int hack;');
    expect(comProntosOriginais(editado, pacote)).toBe(pacote);
  });
});
