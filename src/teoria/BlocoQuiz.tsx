import { useState } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';

type Bloco = Extract<BlocoTeoria, { tipo: 'quiz' }>;

/** Múltipla escolha com explicação. Com mais de uma correta, o aluno marca todas. */
export function BlocoQuiz({ bloco }: { bloco: Bloco }) {
  const varias = bloco.opcoes.filter((o) => o.correta).length > 1;
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [conferido, setConferido] = useState(false);
  const acertou = conferido && bloco.opcoes.every((o, i) => o.correta === marcadas.has(i));

  const marcar = (i: number) => {
    if (conferido) return;
    setMarcadas((m) => {
      if (!varias) return new Set([i]);
      const n = new Set(m);
      if (n.has(i)) n.delete(i); else n.add(i);
      return n;
    });
  };

  const classe = (i: number, correta: boolean) => {
    if (!conferido) return marcadas.has(i) ? 'marcada' : '';
    if (correta && (acertou || marcadas.has(i))) return 'certa';
    return marcadas.has(i) ? 'errada' : '';
  };

  return (
    <div className="bloco">
      <div className="bloco-titulo">❓ Quiz{varias && <span className="etiqueta">marque todas as corretas</span>}</div>
      <Markdown texto={bloco.pergunta} />
      <div role={varias ? 'group' : 'radiogroup'} style={{ marginTop: 8 }}>
        {bloco.opcoes.map((o, i) => (
          <button key={i} className={`quiz-opcao ${classe(i, o.correta)}`} onClick={() => marcar(i)} disabled={conferido}
            role={varias ? 'checkbox' : 'radio'} aria-checked={marcadas.has(i)}>
            <span aria-hidden>{varias ? (marcadas.has(i) ? '☑' : '☐') : (marcadas.has(i) ? '◉' : '○')}</span>
            <Markdown texto={o.texto} inline />
          </button>
        ))}
      </div>
      <div className="linha acoes">
        {!conferido && <button className="botao primario" disabled={marcadas.size === 0} onClick={() => setConferido(true)}>Conferir</button>}
        {conferido && !acertou && <button className="botao" onClick={() => { setConferido(false); setMarcadas(new Set()); }}>Tentar de novo</button>}
      </div>
      {conferido && (
        <div className={`retorno ${acertou ? 'certo' : 'errado'}`} aria-live="polite">
          <strong>{acertou ? 'Correto!' : 'Ainda não.'}</strong>
          {acertou && <Markdown texto={bloco.explicacao} />}
          {!acertou && <span> Pense de novo antes de ver a explicação.</span>}
        </div>
      )}
    </div>
  );
}
