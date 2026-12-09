import { useState } from 'react';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import { compararSaida } from '../conteudo/comparador';
import type { BlocoTeoria } from '../conteudo/teoria';
import { AvisoErro } from './AvisoErro';
import { som } from '../moldura/notificacoes';

type Bloco = Extract<BlocoTeoria, { tipo: 'preveja' }>;

/**
 * "Preveja a saída": o aluno escreve o que acha que sai. Errar só avisa (para ele pensar de novo);
 * a saída aparece ao acertar ou quando ele pede, depois de pelo menos uma tentativa.
 */
export function BlocoPreveja({ bloco }: { bloco: Bloco }) {
  const [previsao, setPrevisao] = useState('');
  const [conferido, setConferido] = useState(false);
  const [tentativas, setTentativas] = useState(0);
  const [revelado, setRevelado] = useState(false);
  const acertou = conferido && compararSaida(bloco.saida, previsao).iguais;
  const encerrado = acertou || revelado;
  const id = `previsao-${bloco.linha}`;

  const conferir = () => {
    if (!previsao.trim() || encerrado) return;
    setConferido(true);
    setTentativas((t) => t + 1);
  };

  return (
    <div className="bloco">
      <div className="bloco-titulo">🔮 Preveja a saída</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <CodigoEstatico codigo={bloco.codigo} linguagem={bloco.linguagem} />
      {bloco.entrada && <p className="muted" style={{ fontSize: 14 }}>Entrada: <code>{bloco.entrada.replaceAll('\n', ' ⏎ ')}</code></p>}
      <label className="rotulo" htmlFor={id}>O que o programa imprime?</label>
      <textarea id={id} className="previsao" rows={Math.max(2, bloco.saida.split('\n').length)} value={previsao}
        onChange={(e) => { setPrevisao(e.target.value); setConferido(false); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); conferir(); } }}
        disabled={encerrado} />
      <div className="linha acoes">
        {!encerrado && <button className="botao primario" disabled={!previsao.trim() || conferido} onClick={conferir}>Conferir</button>}
        {!encerrado && tentativas > 0 && <button className="botao" onClick={() => { som('dica'); setRevelado(true); }}>Revelar resposta</button>}
      </div>
      <div aria-live="polite">
        {acertou && <div className="retorno certo"><strong>Isso mesmo!</strong></div>}
        {conferido && !encerrado && <AvisoErro>Siga o código linha a linha, ajuste a previsão e confira de novo.</AvisoErro>}
        {revelado && (
          <div className="retorno revelado">
            <strong>A saída é:</strong>
            <pre className="saida" style={{ marginTop: 6 }}>{bloco.saida}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
