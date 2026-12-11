import { useMemo } from 'react';
import { Marked } from 'marked';
import { realcar } from '../editor/realce';
import { separarArquivos } from '../conteudo/arquivos';

// O conteúdo é nosso (content/, revisado no PR), então o HTML do Markdown entra direto.
const marked = new Marked({
  gfm: true,
  renderer: {
    code({ text, lang }) {
      return `<pre class="codigo"><code>${realcar(text, lang)}</code></pre>\n`;
    },
  },
});

export function mdParaHtml(texto: string): string {
  return marked.parse(texto, { async: false });
}

export function mdInline(texto: string): string {
  return marked.parseInline(texto, { async: false });
}

export function Markdown({ texto, inline = false, className = 'md' }: { texto: string; inline?: boolean; className?: string }) {
  const html = useMemo(() => (inline ? mdInline(texto) : mdParaHtml(texto)), [texto, inline]);
  return inline
    ? <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
    : <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Código estático com realce (soluções, código das caixas). Vários arquivos: um bloco por arquivo, com o nome. */
export function CodigoEstatico({ codigo, linguagem }: { codigo: string; linguagem: string }) {
  const arquivos = useMemo(() => separarArquivos(codigo), [codigo]);
  if (arquivos) {
    return (
      <div>
        {arquivos.map((a) => (
          <div key={a.nome}>
            <div className="nome-arquivo">{a.nome}{a.pronto ? ' (pronto)' : ''}</div>
            <BlocoRealcado codigo={a.texto} linguagem={/\.(hex|mem)$/.test(a.nome) ? 'texto' : linguagem} />
          </div>
        ))}
      </div>
    );
  }
  return <BlocoRealcado codigo={codigo} linguagem={linguagem} />;
}

function BlocoRealcado({ codigo, linguagem }: { codigo: string; linguagem: string }) {
  const html = useMemo(() => realcar(codigo, linguagem), [codigo, linguagem]);
  return <pre className="codigo"><code dangerouslySetInnerHTML={{ __html: html }} /></pre>;
}
