import { useState } from 'react';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import { lacunaCorreta, preencherLacunas, type BlocoTeoria, type Lacuna } from '../conteudo/teoria';
import { AvisoErro } from './AvisoErro';
import { som } from '../moldura/notificacoes';

type Bloco = Extract<BlocoTeoria, { tipo: 'lacuna' }>;

/**
 * Completar lacunas no código. Errar só avisa (sem dizer qual lacuna está errada); ao acertar ou
 * ao pedir a resposta, cada lacuna fica verde/vermelha e aparece o código completo e a saída.
 */
export function BlocoLacuna({ bloco }: { bloco: Bloco }) {
  const lacunas = bloco.partes.filter((p): p is Lacuna => typeof p !== 'string');
  const [respostas, setRespostas] = useState<string[]>(() => lacunas.map(() => ''));
  const [conferido, setConferido] = useState(false);
  const [tentativas, setTentativas] = useState(0);
  const [revelado, setRevelado] = useState(false);
  const certas = lacunas.map((l, i) => lacunaCorreta(l, respostas[i] ?? ''));
  const tudoCerto = conferido && certas.every(Boolean);
  const encerrado = tudoCerto || revelado;
  const algumaPreenchida = respostas.some((r) => r.trim());

  const mudar = (i: number, v: string) => {
    setRespostas((r) => r.map((x, j) => (j === i ? v : x)));
    setConferido(false);
  };
  const conferir = () => {
    if (encerrado || !algumaPreenchida) return;
    setConferido(true);
    setTentativas((t) => t + 1);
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
            const estado = encerrado ? (certas[i] ? 'certa' : 'errada') : '';
            return (
              <input key={idx} className={estado} value={respostas[i]} aria-label={`Lacuna ${i + 1}`} readOnly={encerrado}
                size={Math.max(3, p.respostas[0]!.length + 1)} autoCapitalize="off" autoCorrect="off" spellCheck={false}
                onChange={(e) => mudar(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') conferir(); }} />
            );
          })}
        </code>
      </pre>
      <div className="linha acoes">
        {!encerrado && <button className="botao primario" disabled={!algumaPreenchida || conferido} onClick={conferir}>Conferir</button>}
        {!encerrado && tentativas > 0 && <button className="botao" onClick={() => { som('dica'); setRevelado(true); }}>Revelar resposta</button>}
      </div>
      <div aria-live="polite">
        {conferido && !encerrado && <AvisoErro>Releia o código ao redor das lacunas, corrija e confira de novo.</AvisoErro>}
        {tudoCerto && (
          <div className="retorno certo">
            <strong>Tudo certo!</strong>
            {bloco.saida !== undefined && <> O programa imprime:<pre className="saida" style={{ marginTop: 6 }}>{bloco.saida}</pre></>}
          </div>
        )}
        {revelado && !tudoCerto && (
          <div className="retorno revelado">
            <strong>Resposta:</strong>
            <CodigoEstatico codigo={preencherLacunas(bloco.partes)} linguagem={bloco.linguagem} />
            {bloco.saida !== undefined && <>O programa imprime:<pre className="saida" style={{ marginTop: 6 }}>{bloco.saida}</pre></>}
          </div>
        )}
      </div>
    </div>
  );
}
