// Renderizadores de memória (pilha + heap com setas de ponteiros) e de lista ligada.
// Na memória o layout é HTML (quebra em coluna no celular) e as setas são medidas no DOM depois de desenhar.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { CelulaMem, Destaque, DesenhoLista, DesenhoMemoria } from './tipos';

const cls = (d: Destaque | undefined) => (d ? ` d-${d}` : '');

function Celula({ c, ponteiro }: { c: CelulaMem; ponteiro: boolean }) {
  return (
    <div className={`mem-celula${cls(c.destaque)}${ponteiro ? ' ponteiro' : ''}`} data-mem={c.id}>
      {c.rotulo && <span className="mem-rotulo">{c.rotulo}</span>}
      <span className="mem-valor">{c.valor}</span>
    </div>
  );
}

interface Caminho { d: string; pendurada: boolean }

/** Seta de (x1,y1) até a borda mais próxima do retângulo alvo, curva quando os dois estão na mesma coluna. */
function caminho(o: DOMRect, a: DOMRect, base: DOMRect): string {
  const x1 = o.left + o.width / 2 - base.left;
  const y1 = o.top + o.height / 2 - base.top;
  const meioAlvo = a.top + a.height / 2 - base.top;
  if (a.left >= o.right - 4) {
    const x2 = a.left - base.left;
    const dx = Math.max(30, (x2 - x1) / 2);
    return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${meioAlvo} ${x2 - 1},${meioAlvo}`;
  }
  if (a.right <= o.left + 4) {
    const x2 = a.right - base.left;
    const dx = Math.max(30, (x1 - x2) / 2);
    return `M${x1},${y1} C${x1 - dx},${y1} ${x2 + dx},${meioAlvo} ${x2 + 1},${meioAlvo}`;
  }
  // Mesma coluna: sai pela direita e volta em laço até a borda direita do alvo.
  const x2 = a.right - base.left;
  const volta = Math.max(o.right, a.right) - base.left + 28;
  return `M${x1},${y1} C${volta},${y1} ${volta},${meioAlvo} ${x2 + 1},${meioAlvo}`;
}

export function DesenhoMemoriaView({ d }: { d: DesenhoMemoria }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [caminhos, setCaminhos] = useState<Caminho[]>([]);
  const ponteiros = new Set(d.setas.map((s) => s.de));
  const liberados = new Set(d.heap.filter((b) => b.liberado).map((b) => b.id));

  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => {
      const base = el.getBoundingClientRect();
      const achar = (id: string) => el.querySelector<HTMLElement>(`[data-mem="${CSS.escape(id)}"]`);
      const r: Caminho[] = [];
      for (const s of d.setas) {
        const o = achar(s.de), a = achar(s.para);
        if (!o || !a) continue;
        const bloco = /^@\d+/.exec(s.para)?.[0];
        r.push({ d: caminho(o.getBoundingClientRect(), a.getBoundingClientRect(), base), pendurada: bloco !== undefined && liberados.has(bloco) });
      }
      setCaminhos(r);
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
    // liberados é derivado de d
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  const descricao = d.setas.length
    ? `Ponteiros: ${d.setas.map((s) => `${s.de.replace(/^.*:/, '')} aponta para ${s.para.replace(/^.*:/, '')}`).join('; ')}.`
    : 'Nenhum ponteiro apontando.';

  return (
    <div className="mem" ref={caixa} role="img" aria-label={descricao}>
      <div className="mem-col">
        <div className="mem-titulo">Pilha <span className="muted">(variáveis locais)</span></div>
        {d.pilha.length === 0 && <div className="muted vis-vazio">(vazia)</div>}
        {d.pilha.map((q, k) => (
          <div key={k} className={`mem-quadro${k === d.pilha.length - 1 ? ' atual' : ''}`}>
            <div className="mem-quadro-nome">{q.nome}()</div>
            {q.vars.length === 0 && <div className="muted mem-vazio">sem variáveis</div>}
            {q.vars.map((v) => (
              <div key={v.nome} className="mem-var">
                <div className="mem-var-cab">
                  <span className="mem-tipo">{v.tipo}</span> <strong>{v.nome}</strong>
                  {v.endereco && <span className="mem-end">{v.endereco}</span>}
                </div>
                <div className="mem-celulas" data-mem={v.celulas.length > 1 || v.celulas[0]?.rotulo ? v.id : undefined}>
                  {v.celulas.map((c) => <Celula key={c.id} c={c} ponteiro={ponteiros.has(c.id)} />)}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="mem-col">
        <div className="mem-titulo">Heap <span className="muted">(malloc)</span></div>
        {d.heap.length === 0 && <div className="muted vis-vazio">(nada alocado)</div>}
        {d.heap.map((b) => (
          <div key={b.id} className={`mem-bloco${b.liberado ? ' liberado' : ''}`}>
            <div className="mem-var-cab">
              {b.rotulo && <strong>{b.rotulo}</strong>}
              <span className="mem-end">{b.endereco}</span>
              {b.liberado && <span className="mem-liberado">liberado (free)</span>}
            </div>
            <div className="mem-celulas" data-mem={b.id}>
              {b.celulas.map((c) => <Celula key={c.id} c={c} ponteiro={ponteiros.has(c.id)} />)}
            </div>
          </div>
        ))}
        {d.estaticos && d.estaticos.length > 0 && (
          <>
            <div className="mem-titulo">Dados <span className="muted">(globais e textos fixos)</span></div>
            {d.estaticos.map((e) => (
              <div key={e.id} className="mem-bloco estatico">
                <div className="mem-var-cab"><strong>{e.rotulo}</strong></div>
                <div className="mem-celulas" data-mem={e.celulas.length > 1 ? e.id : undefined}>
                  {e.celulas.map((c) => <Celula key={c.id} c={c} ponteiro={ponteiros.has(c.id)} />)}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      <svg className="mem-setas" aria-hidden="true">
        <defs>
          <marker id="mem-ponta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="mem-ponta" />
          </marker>
        </defs>
        {caminhos.map((c, i) => <path key={i} d={c.d} className={`mem-seta${c.pendurada ? ' pendurada' : ''}`} markerEnd="url(#mem-ponta)" />)}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------- lista ligada (SVG puro)

const NO_V = 40, NO_P = 22, GAP = 34, TOPO = 30, ALT = 34;

export function DesenhoListaView({ d }: { d: DesenhoLista }) {
  const larguraNo = d.dupla ? NO_P + NO_V + NO_P : NO_V + NO_P;
  const passo = larguraNo + GAP;
  const n = d.nos.length;
  const xDe = (i: number) => 10 + i * passo;
  const temSoltos = (d.soltos?.length ?? 0) > 0;
  const ySoltos = TOPO + ALT + 56;
  const largura = Math.max(160, xDe(n) + 50, 10 + (d.soltos?.length ?? 0) * passo + 50);
  const altura = (temSoltos ? ySoltos + ALT : TOPO + ALT) + (d.circular ? 34 : 14);
  const indice = new Map(d.nos.map((no, i) => [no.id, i]));
  const elementos: ReactNode[] = [];
  const meio = TOPO + ALT / 2;

  d.nos.forEach((no, i) => {
    const x = xDe(i);
    const sentinela = d.sentinela && i === 0;
    const xv = d.dupla ? x + NO_P : x;
    elementos.push(
      <g key={no.id} className={`lista-no${cls(no.destaque)}${sentinela ? ' sentinela' : ''}`}>
        <rect x={x} y={TOPO} width={larguraNo} height={ALT} rx={5} />
        {d.dupla && <line x1={x + NO_P} y1={TOPO} x2={x + NO_P} y2={TOPO + ALT} />}
        <line x1={xv + NO_V} y1={TOPO} x2={xv + NO_V} y2={TOPO + ALT} />
        <text x={xv + NO_V / 2} y={meio + 5} textAnchor="middle" className="lista-valor">{sentinela ? 'S' : no.valor}</text>
      </g>,
    );
    // próximo
    const xp = xv + NO_V + NO_P / 2;
    if (i < n - 1) {
      elementos.push(<path key={`p${i}`} d={`M${xp},${meio - (d.dupla ? 6 : 0)} L${xDe(i + 1) - 2},${meio - (d.dupla ? 6 : 0)}`} className="lista-seta" markerEnd="url(#lista-ponta)" />);
    } else if (d.circular && n > 0) {
      const xi = xDe(0);
      const yb = TOPO + ALT + 18;
      elementos.push(<path key="volta" d={`M${xp},${meio} L${xp},${yb} L${xi + 8},${yb} L${xi + 8},${TOPO + ALT + 2}`} className="lista-seta" markerEnd="url(#lista-ponta)" />);
    } else {
      elementos.push(<text key="nulo" x={xp + 14} y={meio + 4} className="lista-nulo">NULL</text>);
      elementos.push(<path key="nulo-s" d={`M${xp},${meio} L${xp + 12},${meio}`} className="lista-seta" />);
    }
    // anterior
    if (d.dupla) {
      const xa = x + NO_P / 2;
      if (i > 0) elementos.push(<path key={`a${i}`} d={`M${xa},${meio + 6} L${xDe(i - 1) + larguraNo + 2},${meio + 6}`} className="lista-seta anterior" markerEnd="url(#lista-ponta)" />);
      else if (!d.circular) elementos.push(<text key="nulo-a" x={x + 2} y={TOPO - 4} className="lista-nulo">NULL</text>);
    }
  });
  if (d.dupla && d.circular && n > 1) {
    // anterior do primeiro aponta para o último (por cima)
    const xa = xDe(0) + NO_P / 2, xu = xDe(n - 1) + larguraNo - NO_P / 2;
    elementos.push(<path key="volta-a" d={`M${xa},${TOPO} L${xa},${TOPO - 12} L${xu},${TOPO - 12} L${xu},${TOPO - 2}`} className="lista-seta anterior" markerEnd="url(#lista-ponta)" />);
  }

  // ponteiros com nome
  const porNo = new Map<string, string[]>();
  const nulos: string[] = [];
  for (const p of d.ponteiros ?? []) {
    if (p.no === null || !indice.has(p.no) && !d.soltos?.some((s) => s.id === p.no)) nulos.push(p.rotulo);
    else porNo.set(p.no, [...(porNo.get(p.no) ?? []), p.rotulo]);
  }

  d.soltos?.forEach((s, k) => {
    const x = 10 + k * passo;
    elementos.push(
      <g key={`s${s.id}`} className={`lista-no solto${cls(s.destaque)}`}>
        <rect x={x} y={ySoltos} width={NO_V + NO_P} height={ALT} rx={5} />
        <line x1={x + NO_V} y1={ySoltos} x2={x + NO_V} y2={ySoltos + ALT} />
        <text x={x + NO_V / 2} y={ySoltos + ALT / 2 + 5} textAnchor="middle" className="lista-valor">{s.valor}</text>
      </g>,
    );
    const alvo = s.proximo != null ? indice.get(s.proximo) : undefined;
    if (alvo !== undefined) {
      const xs = x + NO_V + NO_P / 2;
      elementos.push(<path key={`sp${s.id}`} d={`M${xs},${ySoltos + 4} L${xDe(alvo) + 12},${TOPO + ALT + 3}`} className="lista-seta" markerEnd="url(#lista-ponta)" />);
    }
  });

  const rotulos: ReactNode[] = [];
  for (const [id, nomes] of porNo) {
    const i = indice.get(id);
    const solto = d.soltos?.findIndex((s) => s.id === id) ?? -1;
    if (i !== undefined) rotulos.push(<text key={`r${id}`} x={xDe(i) + larguraNo / 2} y={TOPO - (d.dupla && i === 0 ? 18 : 6)} textAnchor="middle" className="lista-ponteiro">{nomes.join(', ')} ▼</text>);
    else if (solto >= 0) rotulos.push(<text key={`r${id}`} x={10 + solto * passo + (NO_V + NO_P) / 2} y={ySoltos + ALT + 14} textAnchor="middle" className="lista-ponteiro">▲ {nomes.join(', ')}</text>);
  }

  const resumo = `Lista: ${d.nos.filter((_, i) => !(d.sentinela && i === 0)).map((x) => x.valor).join(' → ') || 'vazia'}`;
  return (
    <div className="rolagem-x">
      {nulos.length > 0 && <div className="lista-nulos">{nulos.join(', ')} = NULL</div>}
      <svg className="lista" viewBox={`0 0 ${largura} ${altura + (temSoltos ? 14 : 0)}`} width={largura} height={altura + (temSoltos ? 14 : 0)} role="img" aria-label={resumo}>
        <defs>
          <marker id="lista-ponta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="mem-ponta" />
          </marker>
        </defs>
        {elementos}
        {rotulos}
      </svg>
    </div>
  );
}
