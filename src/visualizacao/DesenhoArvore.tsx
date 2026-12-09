// Renderizadores de árvore (binária, n-ária, floresta, B-tree, trie, rubro-negra) e de grafo.
// Cores pelas classes d-* (tokens); a cor da rubro-negra também aparece em texto (V/P no canto do nó).
import type { Destaque, DesenhoArvore, DesenhoGrafo } from './tipos';
import { layoutArvore } from './layout';

const cls = (d: Destaque | undefined) => (d ? ` d-${d}` : '');

export function ArvoreView({ d }: { d: DesenhoArvore }) {
  if (!d.nos.length) return <div className="muted vis-vazio">(árvore vazia)</div>;
  const { pos, largura, altura } = layoutArvore(d);
  const aria = `Árvore com ${d.nos.length} nós: ${d.nos.map((n) => n.valor).join(', ')}`;
  return (
    <div className="rolagem-x">
      <svg className="arv" viewBox={`-8 0 ${largura + 16} ${altura}`} style={{ maxWidth: (largura + 16) * 1.25, minWidth: Math.min(largura, 560) * 0.75 }}
        role="img" aria-label={aria}>
        {d.nos.map((n) => {
          const p = pos.get(n.id);
          if (!p) return null;
          return n.filhos.map((f) => {
            const q = f === null ? undefined : pos.get(f);
            if (!q) return null;
            const filho = d.nos.find((m) => m.id === f)!;
            return (
              <g key={`${n.id}-${f}`} className={`arv-aresta${cls(filho.destaque === 'apagado' ? 'apagado' : undefined)}`}>
                <line x1={p.x} y1={p.y + 14} x2={q.x} y2={q.y - 14} />
                {filho.aresta && <text x={(p.x + q.x) / 2 + (q.x < p.x ? -8 : 8)} y={(p.y + q.y) / 2 + 4} textAnchor="middle" className="arv-rotulo-aresta">{filho.aresta}</text>}
              </g>
            );
          });
        })}
        {d.nos.map((n) => {
          const p = pos.get(n.id);
          if (!p) return null;
          const ponteiros = d.ponteiros?.filter((x) => x.no === n.id).map((x) => x.rotulo) ?? [];
          return (
            <g key={n.id} className={`arv-no${cls(n.destaque)}${n.cor ? ` cor-${n.cor}` : ''}`}>
              <rect x={p.x - p.w / 2} y={p.y - 14} width={p.w} height={28} rx={n.valor.includes(' ') ? 6 : 14} />
              {n.marcado && <rect className="arv-marca" x={p.x - p.w / 2 + 3} y={p.y - 11} width={p.w - 6} height={22} rx={11} />}
              <text x={p.x} y={p.y + 5} textAnchor="middle" className="arv-valor">{n.valor.split(' ').join(' │ ')}</text>
              {n.cor && <text x={p.x + p.w / 2 + 2} y={p.y - 12} className="arv-cor">{n.cor === 'vermelho' ? 'V' : 'P'}</text>}
              {n.nota && <text x={p.x} y={p.y + 27} textAnchor="middle" className="arv-nota">{n.nota}</text>}
              {ponteiros.length > 0 && <text x={p.x} y={p.y - 19} textAnchor="middle" className="vis-ponteiro-svg">{ponteiros.join(', ')} ▼</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const R = 17;

/** Segmento entre dois vértices, encurtado pelo raio (e deslocado de lado se houver a aresta de volta). */
function segmento(a: { x: number; y: number }, b: { x: number; y: number }, lado: number) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, ox = -uy * lado, oy = ux * lado;
  return { x1: a.x + ux * R + ox, y1: a.y + uy * R + oy, x2: b.x - ux * R + ox, y2: b.y - uy * R + oy, ux, uy, ox: -uy, oy: ux };
}

export function GrafoView({ d, aoClicarFundo, aoClicarVertice, aoClicarAresta, selecionado }: {
  d: DesenhoGrafo;
  aoClicarFundo?: (x: number, y: number) => void;
  aoClicarVertice?: (id: number) => void;
  aoClicarAresta?: (k: number) => void;
  selecionado?: number | null;
}) {
  const v = new Map(d.vertices.map((x) => [x.id, x]));
  const editavel = !!aoClicarFundo;
  const aria = `Grafo ${d.dirigido ? 'dirigido' : 'não dirigido'}: ${d.arestas.map((a) => `${v.get(a.de)?.rotulo}${d.dirigido ? '→' : '–'}${v.get(a.para)?.rotulo}${d.pesos ? ` (${a.peso})` : ''}`).join(', ') || 'sem arestas'}`;
  return (
    <svg className={`grafo${editavel ? ' editavel' : ''}`} viewBox="0 0 400 260" role="img" aria-label={aria}
      onClick={editavel ? (e) => {
        if (e.target !== e.currentTarget && !(e.target as Element).classList.contains('grafo-fundo')) return;
        const svg = e.currentTarget, pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
        aoClicarFundo!(Math.round(p.x), Math.round(p.y));
      } : undefined}>
      {editavel && <rect className="grafo-fundo" x={0} y={0} width={400} height={260} />}
      {d.arestas.map((a, k) => {
        const p = v.get(a.de), q = v.get(a.para);
        if (!p || !q) return null;
        const volta = d.dirigido && d.arestas.some((b) => b.de === a.para && b.para === a.de);
        const s = segmento(p, q, volta ? 6 : 0);
        const mx = (s.x1 + s.x2) / 2 + s.ox * 10, my = (s.y1 + s.y2) / 2 + s.oy * 10;
        return (
          <g key={k} className={`grafo-a${cls(a.destaque)}`} onClick={aoClicarAresta ? (e) => { e.stopPropagation(); aoClicarAresta(k); } : undefined}>
            {aoClicarAresta && <line className="grafo-alvo" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />}
            <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
            {d.dirigido && (
              <polygon points={`${s.x2},${s.y2} ${s.x2 - s.ux * 10 + s.ox * 5},${s.y2 - s.uy * 10 + s.oy * 5} ${s.x2 - s.ux * 10 - s.ox * 5},${s.y2 - s.uy * 10 - s.oy * 5}`} />
            )}
            {d.pesos && <text x={mx} y={my + 4} textAnchor="middle" className="grafo-peso">{a.peso}</text>}
          </g>
        );
      })}
      {d.vertices.map((x) => (
        <g key={x.id} className={`grafo-v${cls(x.destaque)}${selecionado === x.id ? ' selecionado' : ''}`}
          onClick={aoClicarVertice ? (e) => { e.stopPropagation(); aoClicarVertice(x.id); } : undefined}>
          <circle cx={x.x} cy={x.y} r={R} />
          <text x={x.x} y={x.y + 5} textAnchor="middle" className="grafo-rotulo">{x.rotulo}</text>
          {x.nota !== undefined && <text x={x.x} y={x.y - R - 5} textAnchor="middle" className="grafo-nota">{x.nota}</text>}
        </g>
      ))}
    </svg>
  );
}
