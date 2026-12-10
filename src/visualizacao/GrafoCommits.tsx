// Grafo de commits (Git): bolinhas e trilhos à esquerda (SVG), hash, rótulos e mensagem à direita.
// O layout é o de src/git/grafo.ts; as cores das faixas são as séries (--serie-1..6), como nos gráficos.
import type { GrafoRepo } from '../git/grafo';
import { layoutCommits } from '../git/grafo';

const LH = 28, CW = 16, R = 5;
const x = (c: number) => 10 + c * CW;
const y = (l: number) => l * LH + LH / 2;
const cor = (c: number) => `var(--serie-${(c % 6) + 1})`;

export function GrafoCommits({ grafo, vazio = 'Ainda não há commits.' }: { grafo: GrafoRepo; vazio?: string }) {
  if (!grafo.commits.length) return <p className="muted gc-vazio">{vazio}</p>;
  const { pos, arestas, colunas } = layoutCommits(grafo.commits);
  const largura = colunas * CW + 8;
  return (
    <div className="grafo-commits" style={{ ['--gc-largura' as string]: `${largura}px` }}>
      <svg className="gc-svg" width={largura} height={grafo.commits.length * LH} aria-hidden="true">
        {arestas.map((a) => {
          const x1 = x(a.c1), y1 = y(a.l1), x2 = x(a.c2), y2 = y(a.l2);
          // Mesma coluna: reta. Primeiro pai noutra coluna: desce na do filho e curva no fim (ramos que se juntam).
          // Outro pai (merge): curva logo no começo para a coluna do pai.
          const d = a.c1 === a.c2 ? `M${x1} ${y1}V${y2}`
            : a.primeiro ? `M${x1} ${y1}V${y2 - LH}C${x1} ${y2 - LH / 2} ${x2} ${y2 - LH / 2} ${x2} ${y2}`
              : `M${x1} ${y1}C${x1} ${y1 + LH / 2} ${x2} ${y1 + LH / 2} ${x2} ${y1 + LH}V${y2}`;
          return <path key={`${a.de}-${a.para}`} d={d} className="gc-trilho" style={{ stroke: cor(a.primeiro ? a.c1 : a.c2) }} />;
        })}
        {grafo.commits.map((c) => {
          const p = pos.get(c.oid)!;
          return (
            <g key={c.oid}>
              {c.head && <circle cx={x(p.coluna)} cy={y(p.linha)} r={R + 4} className="gc-anel" />}
              <circle cx={x(p.coluna)} cy={y(p.linha)} r={c.pais.length > 1 ? R - 1 : R} className="gc-no"
                style={{ fill: c.pais.length > 1 ? 'var(--cor-superficie)' : cor(p.coluna), stroke: cor(p.coluna) }} />
            </g>
          );
        })}
      </svg>
      <ol className="gc-lista" aria-label="Commits, do mais novo para o mais velho">
        {grafo.commits.map((c) => (
          <li key={c.oid} className={c.head ? 'gc-atual' : undefined}>
            <code className="gc-hash">{c.oid.slice(0, 7)}</code>
            {c.rotulos.map((r) => <span key={r.texto} className={`gc-ref gc-${r.tipo}`}>{r.texto}</span>)}
            <span className="gc-titulo">{c.titulo}{c.pais.length > 1 && <span className="sr-only"> (merge)</span>}</span>
          </li>
        ))}
      </ol>
      {grafo.cortados > 0 && <p className="muted gc-vazio">… e mais {grafo.cortados} commits antigos.</p>}
    </div>
  );
}
