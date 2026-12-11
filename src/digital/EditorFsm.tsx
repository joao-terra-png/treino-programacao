// Editor de máquinas de estados (Moore e Mealy): diagrama (arraste os estados) e tabela de transições, os dois
// sempre iguais; editar a tabela muda o diagrama. Também há o modo texto e uma simulação por sequência de entradas.
// Usado nos exercícios "fsm" e no bloco ":::fsm".
import { useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { ErroFsm, fsmParaTexto, lerFsm, problemasDaFsm, simular, transicao, type Maquina } from './fsm';
import '../styles/aoc.css';

const R = 24;

interface Props {
  inicial: string;
  aoMudar?: (texto: string) => void;
  /** Só mostra (teoria): sem edição, com a simulação. */
  soLeitura?: boolean;
}

export function EditorFsm({ inicial, aoMudar, soLeitura }: Props) {
  const [m, setM] = useState<Maquina>(() => lerFsm(inicial));
  const [modoTexto, setModoTexto] = useState(false);
  const [texto, setTexto] = useState(inicial);
  const [erroTexto, setErroTexto] = useState('');
  const [seq, setSeq] = useState('');
  const svg = useRef<SVGSVGElement>(null);
  const arrasto = useRef<{ nome: string; dx: number; dy: number } | null>(null);

  const mudar = (nova: Maquina) => {
    setM(nova);
    const t = fsmParaTexto(nova);
    setTexto(t);
    aoMudar?.(t);
  };
  const largura = Math.max(400, ...m.estados.map((e) => e.x + R + 30));
  const altura = Math.max(260, ...m.estados.map((e) => e.y + R + 30));
  const pos = new Map(m.estados.map((e) => [e.nome, e]));

  const ponto = (e: { clientX: number; clientY: number }) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  const descer = (e: PE, nome: string) => {
    if (soLeitura) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const p = ponto(e), s = pos.get(nome)!;
    arrasto.current = { nome, dx: p.x - s.x, dy: p.y - s.y };
  };
  const mover = (e: PE) => {
    const a = arrasto.current;
    if (!a) return;
    const p = ponto(e);
    const x = Math.max(R, Math.round(p.x - a.dx)), y = Math.max(R, Math.round(p.y - a.dy));
    setM((atual) => ({ ...atual, estados: atual.estados.map((s) => (s.nome === a.nome ? { ...s, x, y } : s)) }));
  };
  const soltar = () => { if (arrasto.current) { arrasto.current = null; mudar(m); } };

  // Transições agrupadas por par (de, para): um arco com os rótulos juntos.
  const arcos = useMemo(() => {
    const g = new Map<string, { de: string; para: string; rotulos: string[] }>();
    for (const t of m.transicoes) {
      const k = `${t.de}\0${t.para}`;
      if (!g.has(k)) g.set(k, { de: t.de, para: t.para, rotulos: [] });
      g.get(k)!.rotulos.push(m.tipo === 'mealy' ? `${t.entrada}/${t.saida || '?'}` : t.entrada);
    }
    return [...g.values()];
  }, [m]);

  const setTransicao = (de: string, entrada: string, para: string, saida?: string) => {
    const resto = m.transicoes.filter((t) => !(t.de === de && t.entrada === entrada));
    const antiga = transicao(m, de, entrada);
    mudar({ ...m, transicoes: para ? [...resto, { de, entrada, para, saida: saida ?? antiga?.saida ?? '' }] : resto });
  };
  const novoEstado = () => {
    let i = 0;
    while (pos.has(`S${i}`)) i++;
    const n = m.estados.length;
    mudar({ ...m, estados: [...m.estados, { nome: `S${i}`, saida: m.tipo === 'moore' ? '0' : '', x: 60 + (n % 5) * 80, y: 60 + Math.floor(n / 5) * 90 }] });
  };
  const apagarEstado = (nome: string) => {
    const estados = m.estados.filter((e) => e.nome !== nome);
    if (!estados.length) return;
    mudar({ ...m, estados, inicio: m.inicio === nome ? estados[0]!.nome : m.inicio, transicoes: m.transicoes.filter((t) => t.de !== nome && t.para !== nome) });
  };
  const aplicarTexto = (t: string) => {
    setTexto(t);
    try { setM(lerFsm(t)); setErroTexto(''); aoMudar?.(t); } catch (e) { setErroTexto(e instanceof ErroFsm ? e.message : String(e)); }
  };

  const simulacao = useMemo(() => {
    const entradas = seq.trim().split(/[\s,]+/).filter(Boolean);
    if (!entradas.length) return null;
    try { return { entradas, ...simular(m, entradas) }; } catch (e) { return { erro: e instanceof Error ? e.message : String(e) }; }
  }, [seq, m]);
  const problemas = problemasDaFsm(m);
  const ativo = simulacao && 'estados' in simulacao ? simulacao.estados.at(-1) : undefined;

  const arco = (de: string, para: string, rotulos: string[], i: number) => {
    const a = pos.get(de)!, b = pos.get(para)!;
    const rotulo = rotulos.join(', ');
    if (de === para) {
      return (
        <g key={i} className="fsm-arco">
          <path d={`M${a.x - 10},${a.y - R + 2} C${a.x - 30},${a.y - R - 40} ${a.x + 30},${a.y - R - 40} ${a.x + 10},${a.y - R + 2}`} markerEnd="url(#fsm-seta)" />
          <text x={a.x} y={a.y - R - 34} textAnchor="middle">{rotulo}</text>
        </g>
      );
    }
    // Arco curvo para a direita do sentido de/para: ida e volta não se sobrepõem.
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d, curva = 22;
    const mx = (a.x + b.x) / 2 + nx * curva, my = (a.y + b.y) / 2 + ny * curva;
    const ini = { x: a.x + (dx / d) * R + nx * 6, y: a.y + (dy / d) * R + ny * 6 };
    const fim = { x: b.x - (dx / d) * (R + 2) + nx * 6, y: b.y - (dy / d) * (R + 2) + ny * 6 };
    return (
      <g key={i} className="fsm-arco">
        <path d={`M${ini.x},${ini.y} Q${mx},${my} ${fim.x},${fim.y}`} markerEnd="url(#fsm-seta)" />
        <text x={mx + nx * 8} y={my + ny * 8 + 4} textAnchor="middle">{rotulo}</text>
      </g>
    );
  };

  const inicio = pos.get(m.inicio);
  return (
    <div className="fsm">
      {!soLeitura && (
        <div className="linha" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button className="botao pequeno" onClick={novoEstado}>+ Estado</button>
          <label className="linha" style={{ gap: 4, fontSize: 14 }}>
            Inicial
            <select value={m.inicio} onChange={(e) => mudar({ ...m, inicio: e.target.value })}>
              {m.estados.map((e) => <option key={e.nome}>{e.nome}</option>)}
            </select>
          </label>
          <span className="espaco" />
          <button className="botao pequeno" aria-pressed={modoTexto} onClick={() => setModoTexto((x) => !x)}>{modoTexto ? 'Diagrama' : 'Texto'}</button>
        </div>
      )}
      {modoTexto ? (
        <div>
          <textarea className="circ-texto mono" rows={Math.max(8, texto.split('\n').length + 1)} value={texto} spellCheck={false}
            aria-label="Máquina como texto" onChange={(e) => aplicarTexto(e.target.value)} />
          {erroTexto && <p className="erro" role="alert">{erroTexto}</p>}
        </div>
      ) : (
        <div className="fsm-grade">
          <div className="circ-area">
            <svg ref={svg} viewBox={`0 0 ${largura} ${altura}`} style={{ width: largura, maxWidth: '100%' }} className="fsm-svg"
              role="img" aria-label={`Diagrama com ${m.estados.length} estados; a tabela ao lado tem as transições`} onPointerMove={mover}>
              <defs>
                <marker id="fsm-seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" />
                </marker>
              </defs>
              {inicio && <path className="fsm-arco" d={`M${inicio.x - R - 24},${inicio.y} L${inicio.x - R - 2},${inicio.y}`} markerEnd="url(#fsm-seta)" />}
              {arcos.map((a, i) => arco(a.de, a.para, a.rotulos, i))}
              {m.estados.map((e) => (
                <g key={e.nome} className={`fsm-estado${ativo === e.nome ? ' ativo' : ''}`} transform={`translate(${e.x},${e.y})`}
                  onPointerDown={(ev) => descer(ev, e.nome)} onPointerUp={soltar} style={{ cursor: soLeitura ? 'default' : 'grab' }}>
                  <circle r={R} />
                  <text y={m.tipo === 'moore' ? -2 : 5} textAnchor="middle" className="nome">{e.nome}</text>
                  {m.tipo === 'moore' && <text y={14} textAnchor="middle" className="saida">{e.saida || '?'}</text>}
                </g>
              ))}
            </svg>
          </div>
          <table className="fsm-tabela">
            <caption className="muted">Próximo estado{m.tipo === 'mealy' ? ' / saída' : ''} para cada entrada</caption>
            <thead>
              <tr>
                <th scope="col">Estado</th>
                {m.tipo === 'moore' && <th scope="col">Saída</th>}
                {m.entradas.map((x) => <th key={x} scope="col">entrada {x}</th>)}
                {!soLeitura && <th />}
              </tr>
            </thead>
            <tbody>
              {m.estados.map((e) => (
                <tr key={e.nome}>
                  <th scope="row">{e.nome === m.inicio ? '→ ' : ''}{e.nome}</th>
                  {m.tipo === 'moore' && (
                    <td>{soLeitura ? e.saida : (
                      <input className="fsm-campo mono" value={e.saida} aria-label={`Saída de ${e.nome}`}
                        onChange={(ev) => mudar({ ...m, estados: m.estados.map((s) => (s.nome === e.nome ? { ...s, saida: ev.target.value.trim() } : s)) })} />
                    )}</td>
                  )}
                  {m.entradas.map((x) => {
                    const t = transicao(m, e.nome, x);
                    if (soLeitura) return <td key={x} className="mono">{t ? `${t.para}${m.tipo === 'mealy' ? ` / ${t.saida}` : ''}` : '—'}</td>;
                    return (
                      <td key={x}>
                        <select value={t?.para ?? ''} aria-label={`De ${e.nome} com ${x} vai para`} onChange={(ev) => setTransicao(e.nome, x, ev.target.value)}>
                          <option value="">—</option>
                          {m.estados.map((s) => <option key={s.nome}>{s.nome}</option>)}
                        </select>
                        {m.tipo === 'mealy' && t && (
                          <input className="fsm-campo mono" value={t.saida} aria-label={`Saída de ${e.nome} com ${x}`}
                            onChange={(ev) => setTransicao(e.nome, x, t.para, ev.target.value.trim())} />
                        )}
                      </td>
                    );
                  })}
                  {!soLeitura && (
                    <td><button className="botao pequeno" aria-label={`Apagar ${e.nome}`} disabled={m.estados.length < 2} onClick={() => apagarEstado(e.nome)}>✕</button></td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!soLeitura && problemas.length > 0 && <p className="muted" style={{ fontSize: 13 }}>Falta: {problemas.slice(0, 3).join('; ')}{problemas.length > 3 ? '…' : ''}</p>}
      <label className="fsm-sim">
        <span className="rotulo">Simular: entradas separadas por espaço (ex.: {m.entradas.slice(0, 2).join(' ')} {m.entradas[0]})</span>
        <input className="mono" value={seq} onChange={(e) => setSeq(e.target.value)} />
      </label>
      {simulacao && ('erro' in simulacao
        ? <p className="erro">{simulacao.erro}</p>
        : (
          <table className="fsm-tabela mono">
            <tbody>
              <tr><th scope="row">entrada</th><td />{simulacao.entradas.map((x, i) => <td key={i}>{x}</td>)}</tr>
              <tr><th scope="row">estado</th>{simulacao.estados.map((s, i) => <td key={i}>{s}</td>)}</tr>
              <tr><th scope="row">saída</th><td>{m.tipo === 'moore' ? pos.get(m.inicio)?.saida : ''}</td>{simulacao.saidas.map((s, i) => <td key={i}><strong>{s}</strong></td>)}</tr>
            </tbody>
          </table>
        ))}
    </div>
  );
}
