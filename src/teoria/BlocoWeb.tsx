import { useState } from 'react';
import { Editor } from '../editor/Editor';
import { Markdown } from '../components/Markdown';
import { Previa } from '../components/Previa';
import type { BlocoTeoria } from '../conteudo/teoria';

type Bloco = Extract<BlocoTeoria, { tipo: 'executar' }>;

/** ":::executar" com HTML: editor + prévia ao vivo (a página muda enquanto você digita). */
export function BlocoWeb({ bloco }: { bloco: Bloco }) {
  const [codigo, setCodigo] = useState(bloco.codigo);
  const [chave, setChave] = useState(0);
  const restaurar = () => { setCodigo(bloco.codigo); setChave((k) => k + 1); };
  return (
    <div className="bloco">
      <div className="bloco-titulo">▶ Experimente<span className="muted" style={{ fontWeight: 400 }}> · a prévia muda enquanto você digita</span></div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <div className="bloco-web">
        <Editor key={chave} valorInicial={bloco.codigo} linguagem="html" rotulo="Código da página" aoMudar={setCodigo} alturaMin="0" alturaMax="420px" />
        <Previa codigo={codigo} altura={220} />
      </div>
      <div className="linha acoes">
        <button className="botao" onClick={restaurar}>Restaurar</button>
      </div>
    </div>
  );
}
