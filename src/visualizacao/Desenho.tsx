// Renderizadores genéricos do motor de visualização. As cores vêm dos tokens (classes d-*), e todo
// destaque importante também aparece em texto (ponteiros com o nome da variável e a explicação do passo).
import type { Desenho as TDesenho, Destaque } from './tipos';
import { DesenhoListaView, DesenhoMemoriaView } from './DesenhoMemoria';
import { Grafico } from './Grafico';
import { ArvoreView, GrafoView } from './DesenhoArvore';

const cls = (d: Destaque | undefined) => (d ? ` d-${d}` : '');

function Ponteiros({ ponteiros, indice }: { ponteiros: { indice: number; rotulo: string }[] | undefined; indice: number }) {
  const aqui = ponteiros?.filter((p) => p.indice === indice) ?? [];
  return <div className="vis-ponteiro">{aqui.length ? `▲ ${aqui.map((p) => p.rotulo).join(', ')}` : ''}</div>;
}

function Barras({ d }: { d: Extract<TDesenho, { tipo: 'vetor' }> }) {
  const nums = d.valores.map((v) => (typeof v === 'number' ? v : Number(v) || 0));
  const max = Math.max(1, ...nums);
  const L = 40, G = 8, H = 120;
  const largura = d.valores.length * (L + G);
  return (
    <svg className="vis-barras" viewBox={`0 0 ${largura} ${H + 58}`} style={{ maxWidth: largura * 1.3 }} role="img"
      aria-label={`Vetor: ${d.valores.join(', ')}`}>
      {nums.map((v, i) => {
        const h = Math.max(3, (v / max) * H);
        const x = i * (L + G) + G / 2;
        const ponteiros = d.ponteiros?.filter((p) => p.indice === i).map((p) => p.rotulo) ?? [];
        return (
          <g key={i} className={`vis-barra${cls(d.destaques?.[i])}`}>
            <rect x={x} y={H - h + 16} width={L} height={h} rx={4} />
            <text x={x + L / 2} y={H - h + 11} textAnchor="middle" className="vis-valor">{d.valores[i]}</text>
            <text x={x + L / 2} y={H + 32} textAnchor="middle" className="vis-indice">{i + (d.base ?? 0)}</text>
            {ponteiros.length > 0 && <text x={x + L / 2} y={H + 50} textAnchor="middle" className="vis-ponteiro-svg">▲ {ponteiros.join(', ')}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function Caixas({ d }: { d: Extract<TDesenho, { tipo: 'vetor' }> }) {
  if (!d.valores.length) return <div className="muted vis-vazio">(vazio)</div>;
  return (
    <div className="vis-caixas">
      {d.valores.map((v, i) => (
        <div key={i} className="vis-celula">
          <div className={`vis-caixa${cls(d.destaques?.[i])}`}>{v === ' ' ? '␣' : v}</div>
          <div className="vis-indice">{d.indices?.[i] ?? i + (d.base ?? 0)}</div>
          <Ponteiros ponteiros={d.ponteiros} indice={i} />
        </div>
      ))}
    </div>
  );
}

function Pilha({ d }: { d: Extract<TDesenho, { tipo: 'pilha' }> }) {
  return (
    <div className="vis-pilha">
      {d.itens.length === 0 && <div className="muted vis-vazio">(vazia)</div>}
      {[...d.itens].reverse().map((it, k) => (
        <div key={d.itens.length - k} className={`vis-caixa${k === 0 ? cls(d.destaque) : ''}`}>
          {it}{k === 0 && <span className="vis-rotulo-lado">← topo</span>}
        </div>
      ))}
      <div className="vis-base" />
    </div>
  );
}

function Fila({ d }: { d: Extract<TDesenho, { tipo: 'fila' }> }) {
  if (!d.itens.length) return <div className="muted vis-vazio">(vazia)</div>;
  const n = d.itens.length;
  return (
    <div className="vis-caixas">
      {d.itens.map((it, i) => (
        <div key={i} className="vis-celula">
          <div className={`vis-caixa largo${i === 0 ? cls(d.destaqueInicio) : ''}${i === n - 1 && i !== 0 ? cls(d.destaqueFim) : ''}${i === 0 && n === 1 && !d.destaqueInicio ? cls(d.destaqueFim) : ''}`}>{it}</div>
          <div className="vis-ponteiro">{[i === 0 ? 'início' : '', i === n - 1 ? 'fim' : ''].filter(Boolean).join(' / ')}</div>
        </div>
      ))}
    </div>
  );
}

function Tabela({ d }: { d: Extract<TDesenho, { tipo: 'tabela' }> }) {
  const destaque = (l: number, c: number) => d.destaques?.find((x) => x.l === l && x.c === c)?.d;
  return (
    <div className="rolagem-x">
      <table className="vis-tabela">
        {d.colunas && (
          <thead><tr>{d.linhas && <th />}{d.colunas.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        )}
        <tbody>
          {d.celulas.map((linha, l) => (
            <tr key={l}>
              {d.linhas && <th>{d.linhas[l]}</th>}
              {linha.map((v, c) => <td key={c} className={cls(destaque(l, c)).trim()}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Desenho({ d }: { d: TDesenho }) {
  const corpo = (() => {
    switch (d.tipo) {
      case 'vetor': return d.modo === 'barras' ? <Barras d={d} /> : <Caixas d={d} />;
      case 'pilha': return <Pilha d={d} />;
      case 'fila': return <Fila d={d} />;
      case 'tabela': return <Tabela d={d} />;
      case 'memoria': return <DesenhoMemoriaView d={d} />;
      case 'lista': return <DesenhoListaView d={d} />;
      case 'grafico': return <Grafico d={d} />;
      case 'arvore': return <ArvoreView d={d} />;
      case 'grafo': return <GrafoView d={d} />;
    }
  })();
  return (
    <figure className="vis-desenho">
      {d.titulo && <figcaption>{d.titulo}</figcaption>}
      {corpo}
    </figure>
  );
}
