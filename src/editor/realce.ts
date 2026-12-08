// Realce de código estático (blocos de Markdown, soluções) com o mesmo parser e as mesmas
// classes do editor, para o código ter a mesma cara nos dois lugares.
import { highlightCode, classHighlighter } from '@lezer/highlight';
import { pythonLanguage } from '@codemirror/lang-python';

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const parsers: Record<string, typeof pythonLanguage.parser> = {
  python: pythonLanguage.parser,
  py: pythonLanguage.parser,
};

/** Devolve HTML com <span class="tok-..."> (ou só o texto escapado, se a linguagem não tiver parser). */
export function realcar(codigo: string, linguagem: string | undefined): string {
  const parser = linguagem ? parsers[linguagem] : undefined;
  if (!parser) return escapar(codigo);
  let html = '';
  highlightCode(
    codigo,
    parser.parse(codigo),
    classHighlighter,
    (texto, classes) => { html += classes ? `<span class="${classes}">${escapar(texto)}</span>` : escapar(texto); },
    () => { html += '\n'; },
  );
  return html;
}
