import { useState } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { AvisoErro } from './AvisoErro';
import { som } from '../moldura/notificacoes';

type Bloco = Extract<BlocoTeoria, { tipo: 'quiz' }>;

/**
 * Múltipla escolha com explicação. Com mais de uma correta, o aluno marca todas.
 * Errar só avisa, sem mostrar qual opção está certa ou errada; as corretas e a explicação
 * aparecem ao acertar ou quando o aluno pede.
 */
export function BlocoQuiz({ bloco }: { bloco: Bloco }) {
  const varias = bloco.opcoes.filter((o) => o.correta).length > 1;
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [conferido, setConferido] = useState(false);
  const [tentativas, setTentativas] = useState(0);
  const [revelado, setRevelado] = useState(false);
  const acertou = conferido && bloco.opcoes.every((o, i) => o.correta === marcadas.has(i));
  const encerrado = acertou || revelado;

  const marcar = (i: number) => {
    if (encerrado) return;
    setConferido(false);
    setMarcadas((m) => {
      if (!varias) return new Set([i]);
      const n = new Set(m);
      if (n.has(i)) n.delete(i); else n.add(i);
      return n;
    });
  };

  const classe = (i: number, correta: boolean) => {
    if (!encerrado) return marcadas.has(i) ? 'marcada' : '';
    if (correta) return 'certa';
    return marcadas.has(i) ? 'errada' : '';
  };

  return (
    <div className="bloco">
      <div className="bloco-titulo">❓ Quiz{varias && <span className="etiqueta">marque todas as corretas</span>}</div>
      <Markdown texto={bloco.pergunta} />
      <div role={varias ? 'group' : 'radiogroup'} style={{ marginTop: 8 }}>
        {bloco.opcoes.map((o, i) => (
          <button key={i} className={`quiz-opcao ${classe(i, o.correta)}`} onClick={() => marcar(i)} disabled={encerrado}
            role={varias ? 'checkbox' : 'radio'} aria-checked={marcadas.has(i)}>
            <span aria-hidden>{varias ? (marcadas.has(i) ? '☑' : '☐') : (marcadas.has(i) ? '◉' : '○')}</span>
            <Markdown texto={o.texto} inline />
          </button>
        ))}
      </div>
      <div className="linha acoes">
        {!encerrado && (
          <button className="botao primario" disabled={marcadas.size === 0 || conferido}
            onClick={() => { setConferido(true); setTentativas((t) => t + 1); }}>Conferir</button>
        )}
        {!encerrado && tentativas > 0 && <button className="botao" onClick={() => { som('dica'); setRevelado(true); }}>Revelar resposta</button>}
      </div>
      <div aria-live="polite">
        {conferido && !encerrado && (
          <AvisoErro>{varias ? 'Revise cada opção (pode haver mais de uma certa), mude a escolha e confira de novo.' : 'Pense de novo, mude a escolha e confira outra vez.'}</AvisoErro>
        )}
        {encerrado && (
          <div className={`retorno ${acertou ? 'certo' : 'revelado'}`}>
            <strong>{acertou ? 'Correto!' : `Resposta: ${varias ? 'as opções' : 'a opção'} em verde.`}</strong>
            <Markdown texto={bloco.explicacao} />
          </div>
        )}
      </div>
    </div>
  );
}
