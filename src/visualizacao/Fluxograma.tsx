// Desenho do fluxograma (layout em src/pseudo/fluxograma.ts). O nó do passo atual fica destacado.
import { useEffect, useRef } from 'react';
import type { Fluxograma, NoFluxo } from '../pseudo/fluxograma';

function Forma({ n }: { n: NoFluxo }) {
  const { x, y, w, h } = n;
  switch (n.forma) {
    case 'terminal': return <rect x={x} y={y} width={w} height={h} rx={h / 2} />;
    case 'processo': return <rect x={x} y={y} width={w} height={h} rx={4} />;
    case 'chamada': return (
      <>
        <rect x={x} y={y} width={w} height={h} rx={2} />
        <line x1={x + 8} y1={y} x2={x + 8} y2={y + h} /><line x1={x + w - 8} y1={y} x2={x + w - 8} y2={y + h} />
      </>
    );
    case 'entrada': return <polygon points={`${x + 12},${y} ${x + w},${y} ${x + w - 12},${y + h} ${x},${y + h}`} />;
    case 'saida': return <path d={`M${x},${y} H${x + w} V${y + h - 6} Q${x + (3 * w) / 4},${y + h - 16} ${x + w / 2},${y + h - 6} T${x},${y + h - 6} Z`} />;
    case 'decisao': return <polygon points={`${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`} />;
  }
}

const NOME_FORMA = { terminal: 'terminal', processo: 'processo', chamada: 'chamada de procedimento', entrada: 'entrada', saida: 'saída', decisao: 'decisão' } as const;

export function DesenhoFluxograma({ f, ativo }: { f: Fluxograma; ativo?: string | undefined }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Rola só a caixa do fluxograma para o nó atual ficar visível.
    const c = caixa.current;
    const n = f.nos.find((x) => x.id === ativo);
    const svg = c?.querySelector('svg');
    if (!c || !n || !svg) return;
    const escala = svg.getBoundingClientRect().width / f.largura;
    const topo = n.y * escala, base = (n.y + n.h) * escala;
    if (topo < c.scrollTop || base > c.scrollTop + c.clientHeight) c.scrollTop = Math.max(0, topo - c.clientHeight / 3);
    const esq = n.x * escala, dir = (n.x + n.w) * escala;
    if (esq < c.scrollLeft || dir > c.scrollLeft + c.clientWidth) c.scrollLeft = Math.max(0, (esq + dir) / 2 - c.clientWidth / 2);
  }, [ativo, f]);

  return (
    <div ref={caixa} className="fluxo-caixa">
      {/* Não encolhe abaixo de 75%: no celular a caixa rola em vez de o texto ficar ilegível. */}
      <svg className="fluxo" viewBox={`0 0 ${f.largura} ${f.altura}`} style={{ maxWidth: f.largura * 1.15, minWidth: Math.round(f.largura * 0.75) }} role="img"
        aria-label="Fluxograma do programa">
        <defs>
          <marker id="fluxo-seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="fluxo-ponta" />
          </marker>
        </defs>
        {f.arestas.map((a, k) => (
          <g key={k}>
            <polyline className="fluxo-aresta" points={a.pontos.map((p) => p.join(',')).join(' ')} markerEnd={a.seta ? 'url(#fluxo-seta)' : undefined} />
            {a.rotulo && <text className="fluxo-rotulo" x={a.rotulo.x} y={a.rotulo.y} textAnchor="middle">{a.rotulo.texto}</text>}
          </g>
        ))}
        {f.nos.map((n) => (
          <g key={n.id} className={`fluxo-no fluxo-${n.forma}${n.id === ativo ? ' ativo' : ''}`}>
            <title>{`${NOME_FORMA[n.forma]} (linha ${n.linha}): ${n.texto}`}</title>
            <Forma n={n} />
            <text x={n.x + n.w / 2} y={n.y + n.h / 2 + 4.5} textAnchor="middle">{n.texto}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
