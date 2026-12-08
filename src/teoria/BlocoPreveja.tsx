import { useState } from 'react';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import { compararSaida } from '../conteudo/comparador';
import type { BlocoTeoria } from '../conteudo/teoria';

type Bloco = Extract<BlocoTeoria, { tipo: 'preveja' }>;

/** "Preveja a saída": o aluno escreve o que acha que sai antes de ver a resposta. */
export function BlocoPreveja({ bloco }: { bloco: Bloco }) {
  const [previsao, setPrevisao] = useState('');
  const [revelado, setRevelado] = useState(false);
  const acertou = revelado && compararSaida(bloco.saida, previsao).iguais;
  const id = `previsao-${bloco.linha}`;

  return (
    <div className="bloco">
      <div className="bloco-titulo">🔮 Preveja a saída</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <CodigoEstatico codigo={bloco.codigo} linguagem={bloco.linguagem} />
      {bloco.entrada && <p className="muted" style={{ fontSize: 14 }}>Entrada: <code>{bloco.entrada.replaceAll('\n', ' ⏎ ')}</code></p>}
      <label className="rotulo" htmlFor={id}>O que o programa imprime?</label>
      <textarea id={id} className="previsao" rows={Math.max(2, bloco.saida.split('\n').length)} value={previsao}
        onChange={(e) => { setPrevisao(e.target.value); setRevelado(false); }} disabled={revelado && acertou} />
      <div className="linha acoes">
        {!revelado && <button className="botao primario" onClick={() => setRevelado(true)}>{previsao.trim() ? 'Conferir' : 'Revelar sem responder'}</button>}
        {revelado && !acertou && <button className="botao" onClick={() => { setRevelado(false); }}>Tentar de novo</button>}
      </div>
      {revelado && (
        <div className={`retorno ${acertou ? 'certo' : 'errado'}`} aria-live="polite">
          <strong>{acertou ? 'Isso mesmo!' : previsao.trim() ? 'Não é bem isso. A saída é:' : 'A saída é:'}</strong>
          {!acertou && <pre className="saida" style={{ marginTop: 6 }}>{bloco.saida}</pre>}
        </div>
      )}
    </div>
  );
}
