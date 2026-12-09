import { describe, expect, it } from 'vitest';
import { CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { LanguageSupport } from '@codemirror/language';
import { cLanguage, csharpLanguage, pseudoLanguage } from './linguagens';
import { fontesDe } from './completar';
import type { Lang } from '../runners/types';

const LING = { c: cLanguage, csharp: csharpLanguage, pseudocodigo: pseudoLanguage } as const;

/** Sugestões no fim do texto (como se o aluno tivesse acabado de digitar). */
async function sugestoes(l: keyof typeof LING, doc: string): Promise<{ label: string; detail?: string | undefined }[]> {
  const state = EditorState.create({ doc, extensions: new LanguageSupport(LING[l]) });
  const ctx = new CompletionContext(state, doc.length, true);
  const rs = (await Promise.all(fontesDe(l as Lang).map((f) => f(ctx)))).filter((r): r is CompletionResult => !!r);
  return rs.flatMap((r) => r.options.map((o) => ({ label: o.label, detail: o.detail })));
}

describe('autocomplete da camada 1', () => {
  it('C: palavras-chave, trechos e funções da biblioteca', async () => {
    const s = await sugestoes('c', 'int main(void) {\n    pr');
    expect(s.some((o) => o.label === 'printf' && o.detail === 'escrever na saída')).toBe(true);
    expect(s.some((o) => o.label === 'for' && o.detail === 'laço de 0 a n-1')).toBe(true);
  });

  it('C#: Main, foreach e Console.WriteLine (cw)', async () => {
    const labels = (await sugestoes('csharp', 'x')).map((o) => o.label);
    expect(labels).toEqual(expect.arrayContaining(['Main', 'foreach', 'cw', 'Console']));
  });

  it('nomes do arquivo entram uma vez, sem repetir as palavras-chave', async () => {
    const s = await sugestoes('c', 'int contador = 0;\nint total;\nco');
    const doArquivo = s.filter((o) => o.detail === 'do arquivo').map((o) => o.label);
    expect(doArquivo).toContain('contador');
    expect(doArquivo).not.toContain('int');
  });

  it('não sugere dentro de comentários', async () => {
    expect(await sugestoes('c', 'int x;\n// pr')).toEqual([]);
  });

  it('pseudocódigo: trechos do VisuAlg', async () => {
    const labels = (await sugestoes('pseudocodigo', 'algoritmo "a"\ninicio\n  en')).map((o) => o.label);
    expect(labels).toEqual(expect.arrayContaining(['enquanto', 'escreval', 'algoritmo']));
  });

  it('Python fica com o autocomplete do próprio pacote', () => {
    expect(fontesDe('python')).toEqual([]);
  });
});
