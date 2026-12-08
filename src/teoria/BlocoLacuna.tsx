import { useState } from 'react';
import { Markdown } from '../components/Markdown';
import { lacunaCorreta, type BlocoTeoria, type Lacuna } from '../conteudo/teoria';

type Bloco = Extract<BlocoTeoria, { tipo: 'lacuna' }>;

/** Completar lacunas no código. Mostra a saída esperada quando tudo estiver certo. */
export function BlocoLacuna({ bloco }: { bloco: Bloco }) {
  const lacunas = bloco.partes.filter((p): p is Lacuna => typeof p !== 'string');
  const [respostas, setRespostas] = useState<string[]>(() => lacunas.map(() => ''));
  const [conferido, setConferido] = useState(false);
  const [tentativas, setTentativas] = useState(0);
  const certas = lacunas.map((l, i) => lacunaCorreta(l, respostas[i] ?? ''));
  const tudoCerto = conferido && certas.every(Boolean);

  const mudar = (i: number, v: string) => {
    setRespostas((r) => r.map((x, j) => (j === i ? v : x)));
    setConferido(false);
  };

  let k = 0;
  return (
    <div className="bloco">
      <div className="bloco-titulo">✏️ Complete o código</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <pre className="codigo lacuna-codigo">
        <code>
          {bloco.partes.map((p, idx) => {
            if (typeof p === 'string') return <span key={idx}>{p}</span>;
            const i = k++;
            const estado = conferido ? (certas[i] ? 'certa' : 'errada') : '';
            return (
              <input key={idx} className={estado} value={respostas[i]} aria-label={`Lacuna ${i + 1}`}
                size={Math.max(3, p.respostas[0]!.length + 1)} autoCapitalize="off" autoCorrect="off" spellCheck={false}
                onChange={(e) => mudar(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { setConferido(true); setTentativas((t) => t + 1); } }} />
            );
          })}
        </code>
      </pre>
      <div className="linha acoes">
        <button className="botao primario" onClick={() => { setConferido(true); setTentativas((t) => t + 1); }}>Conferir</button>
        {tentativas > 0 && !tudoCerto && (
          <button className="botao" onClick={() => { setRespostas(lacunas.map((l) => l.respostas[0]!)); setConferido(true); }}>Mostrar respostas</button>
        )}
      </div>
      {conferido && (
        <div className={`retorno ${tudoCerto ? 'certo' : 'errado'}`} aria-live="polite">
          {tudoCerto
            ? <><strong>Tudo certo!</strong>{bloco.saida !== undefined && <> O programa imprime:<pre className="saida" style={{ marginTop: 6 }}>{bloco.saida}</pre></>}</>
            : <><strong>{certas.filter(Boolean).length} de {lacunas.length} certas.</strong> As lacunas em vermelho ainda não estão certas.</>}
        </div>
      )}
    </div>
  );
}
