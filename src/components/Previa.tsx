// Prévia ao vivo de uma página HTML (teoria e exercícios Web): iframe isolado (sandbox sem allow-same-origin,
// então o código do aluno não alcança o site) + o console da página, com as explicações dos erros comuns.
import { useEffect, useRef, useState } from 'react';
import { montarDocumento, type MensagemIframe } from '../runners/web-nucleo';
import { explicarErroJs } from '../runners/js-nucleo';
import { novoCanal } from '../runners/iframe-host';

type Linha = { nivel: string; texto: string; linha?: number };

const LARGURAS = [
  { valor: 0, nome: 'Inteira' },
  { valor: 768, nome: 'Tablet (768 px)' },
  { valor: 375, nome: 'Celular (375 px)' },
];

interface Props {
  codigo: string;
  modulos?: Record<string, string>;
  /** Altura da página em px. */
  altura?: number;
}

export function Previa({ codigo, modulos, altura = 260 }: Props) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [doc, setDoc] = useState<{ srcdoc: string; canal: string } | null>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [largura, setLargura] = useState(0);
  const [recarga, setRecarga] = useState(0);

  // Ao vivo: monta de novo 400 ms depois de parar de digitar.
  useEffect(() => {
    const t = setTimeout(() => {
      const canal = novoCanal();
      setLinhas([]);
      setDoc({ canal, srcdoc: montarDocumento(codigo, { canal, ...(modulos ? { modulos } : {}) }) });
    }, doc ? 400 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo, modulos, recarga]);

  useEffect(() => {
    if (!doc) return;
    const ouvir = (e: MessageEvent) => {
      const m = e.data as MensagemIframe & { canal?: string };
      if (e.source !== iframe.current?.contentWindow || m?.canal !== doc.canal) return;
      if (m.tipo === 'console') setLinhas((l) => [...l.slice(-199), { nivel: m.nivel, texto: m.texto }]);
      else if (m.tipo === 'erro') setLinhas((l) => [...l.slice(-199), { nivel: 'erro', texto: m.mensagem, ...(m.linha ? { linha: m.linha } : {}) }]);
      else if (m.tipo === 'navegou') setLinhas((l) => [...l, { nivel: 'warn', texto: 'A página foi recarregada (formulário enviado sem event.preventDefault()?).' }]);
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, [doc]);

  return (
    <div className="previa">
      <div className="previa-barra linha">
        <span className="rotulo" style={{ margin: 0 }}>Prévia</span>
        <span className="espaco" />
        <label className="muted" style={{ fontSize: 13 }}>
          Largura{' '}
          <select value={largura} onChange={(e) => setLargura(Number(e.target.value))}>
            {LARGURAS.map((l) => <option key={l.valor} value={l.valor}>{l.nome}</option>)}
          </select>
        </label>
        <button className="botao pequeno" onClick={() => setRecarga((n) => n + 1)} title="Carregar a página de novo">↻ Recarregar</button>
      </div>
      <div className="previa-moldura">
        {doc && (
          <iframe ref={iframe} key={doc.canal} title="Prévia da página" sandbox="allow-scripts allow-forms" srcDoc={doc.srcdoc}
            style={{ height: altura, width: largura ? `${largura}px` : '100%' }} />
        )}
      </div>
      {linhas.length > 0 && (
        <div className="previa-console" role="log" aria-label="Console da página">
          {linhas.map((l, i) => {
            const erro = l.nivel === 'erro' || l.nivel === 'error';
            const explicacao = l.nivel === 'erro' ? explicarErroJs(l.texto) : null;
            return (
              <div key={i} className={erro ? 'erro' : l.nivel === 'warn' ? 'aviso' : undefined}>
                {l.texto}{l.linha ? <span className="muted"> (linha {l.linha})</span> : null}
                {explicacao && <div className="muted">→ {explicacao}</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
