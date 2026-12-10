import { useRef, useState } from 'react';
import { Editor, type EditorHandle } from '../editor/Editor';
import { Markdown } from '../components/Markdown';
import { SaidaExecucao } from '../components/SaidaExecucao';
import { Carregando, useExecucao } from '../components/useExecucao';
import type { BlocoTeoria } from '../conteudo/teoria';
import type { RunResult } from '../runners/types';
import { BlocoWeb } from './BlocoWeb';
import { usaExpress } from '../runners/express-simulado';

type Bloco = Extract<BlocoTeoria, { tipo: 'executar' }>;

/** Trecho de código editável e executável (HTML: com a prévia da página). */
export function BlocoExecutar({ bloco }: { bloco: Bloco }) {
  return bloco.linguagem === 'html' ? <BlocoWeb bloco={bloco} /> : <BlocoCodigo bloco={bloco} />;
}

function BlocoCodigo({ bloco }: { bloco: Bloco }) {
  const editor = useRef<EditorHandle>(null);
  const [entrada, setEntrada] = useState(bloco.entrada);
  const [resultado, setResultado] = useState<RunResult | null>(null);
  const [chave, setChave] = useState(0);
  const { rodando, carregando, erroCarga, executar } = useExecucao(bloco.linguagem);

  const rodar = async () => {
    if (rodando) return;
    const r = await executar(editor.current?.codigo() ?? bloco.codigo, entrada, 5000);
    if (r) setResultado(r);
  };
  const restaurar = () => {
    setChave((k) => k + 1);
    setEntrada(bloco.entrada);
    setResultado(null);
  };

  return (
    <div className={bloco.linguagem === 'sql' ? 'bloco tabelas-sql' : 'bloco'}>
      <div className="bloco-titulo">▶ Experimente{bloco.esperaErro && <span className="etiqueta">este código tem um erro</span>}</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <div style={{ marginTop: 8 }}>
        <Editor key={chave} ref={editor} valorInicial={bloco.codigo} linguagem={bloco.linguagem} rotulo="Código do exemplo"
          aoRodar={rodar} diagnosticos={resultado?.diagnostics} alturaMin="0" />
      </div>
      {bloco.entrada !== '' && (
        <>
          <label className="rotulo" htmlFor={`entrada-${bloco.linha}`}>{
            bloco.linguagem === 'sql' ? 'Preparação do banco (roda antes da consulta)'
              : usaExpress(bloco.codigo) ? 'Requisições que chegam ao servidor (uma por linha)'
                : `Entrada (o que o programa lê${bloco.linguagem === 'javascript' ? ' com prompt()' : bloco.linguagem === 'python' ? ' com input()' : ''})`
          }</label>
          <textarea id={`entrada-${bloco.linha}`} className="entrada" rows={Math.min(6, entrada.split('\n').length + 1)}
            value={entrada} onChange={(e) => setEntrada(e.target.value)} />
        </>
      )}
      <div className="linha acoes">
        <button className="botao primario" onClick={rodar} disabled={rodando}>{rodando ? 'Rodando…' : 'Rodar'}</button>
        <button className="botao" onClick={restaurar}>Restaurar</button>
        <span className="muted so-desktop" style={{ fontSize: 13 }}><kbd>Ctrl</kbd>+<kbd>Enter</kbd> no editor</span>
      </div>
      {carregando && <Carregando progresso={carregando} />}
      {erroCarga && <p className="erro">{erroCarga}</p>}
      {resultado && <SaidaExecucao r={resultado} />}
    </div>
  );
}
