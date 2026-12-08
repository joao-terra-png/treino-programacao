// Realce de código estático (blocos de Markdown, soluções) com o mesmo parser e as mesmas
// classes do editor, para o código ter a mesma cara nos dois lugares.
import { highlightCode, classHighlighter } from '@lezer/highlight';
import { LINGUAGENS_REALCE } from './linguagens';

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Devolve HTML com <span class="tok-..."> (ou só o texto escapado, se a linguagem não tiver parser). */
export function realcar(codigo: string, linguagem: string | undefined): string {
  const parser = linguagem ? LINGUAGENS_REALCE[linguagem.toLowerCase()]?.parser : undefined;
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
