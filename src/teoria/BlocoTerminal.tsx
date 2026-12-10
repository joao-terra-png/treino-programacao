// Bloco ":::terminal" da teoria: um terminal de Git para experimentar, com o grafo ao lado.
import { useRef } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { Terminal, type TerminalHandle } from '../git/Terminal';

export function BlocoTerminal({ bloco }: { bloco: Extract<BlocoTeoria, { tipo: 'terminal' }> }) {
  const t = useRef<TerminalHandle>(null);
  return (
    <div className="bloco">
      <div className="bloco-titulo linha">
        <span>⌨ Experimente no terminal</span>
        <span className="espaco" />
        <button className="botao pequeno" onClick={() => t.current?.recomecar()}>Recomeçar</button>
      </div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <Terminal ref={t} preparacao={bloco.preparacao} pasta="~/projeto" rotulo="Terminal de Git" />
    </div>
  );
}
