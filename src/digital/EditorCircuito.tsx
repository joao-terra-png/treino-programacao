// Editor de circuitos de portas lógicas: arraste as peças, clique num pino de saída e depois num de entrada para
// ligar (clicar num pino de entrada ligado solta o fio), clique numa entrada para trocar 0/1. Os fios mostram os
// valores ao vivo e embaixo aparece a expressão de cada saída. O mesmo circuito também pode ser editado como texto
// (alternativa para teclado e leitor de tela). Usado nos exercícios "circuito" e no bloco ":::circuito".
import { useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import {
  avaliarCircuito, circuitoParaTexto, entradasDe, ErroCircuito, expressaoDe, lerCircuito, NOME_PORTA, PINOS, PORTAS, saidasDe,
  tabelaDoCircuito, type Circuito, type Peca, type Porta,
} from './circuito';
import '../styles/aoc.css';

const LARG: Record<string, number> = { entrada: 44, saida: 44 };
const larg = (p: Peca) => LARG[p.tipo] ?? (p.tipo === 'not' ? 56 : p.tipo.startsWith('n') || p.tipo === 'xnor' ? 60 : 52);
const ALT = 40;
const saidaPino = (p: Peca) => ({ x: p.x + larg(p), y: p.y + ALT / 2 });
const entradaPino = (p: Peca, k: number) => ({ x: p.x, y: p.y + (PINOS[p.tipo] === 1 ? ALT / 2 : k === 0 ? 10 : 30) });
const comBolinha = (t: string) => t === 'not' || t === 'nand' || t === 'nor' || t === 'xnor';

/** Corpo da porta (símbolos ANSI), na origem; largura 50 sem a bolinha. */
function Corpo({ tipo }: { tipo: Porta }) {
  const base = tipo.replace(/^n(?!ot)/, '').replace('xn', 'x') as Porta;
  return (
    <>
      {base === 'and' && <path d="M0,0 H28 A20,20 0 0 1 28,40 H0 Z" />}
      {(base === 'or' || base === 'xor' || tipo === 'xnor') && <path d="M2,0 Q22,20 2,40 Q36,40 50,20 Q36,0 2,0 Z" />}
      {(base === 'xor' || tipo === 'xnor') && <path d="M-5,0 Q15,20 -5,40" className="aberto" />}
      {tipo === 'not' && <path d="M0,2 L46,20 L0,38 Z" />}
      {comBolinha(tipo) && <circle cx={tipo === 'not' ? 51 : 55} cy={20} r={5} />}
    </>
  );
}

interface Props {
  inicial: string;
  aoMudar?: (texto: string) => void;
  /** Portas que a paleta oferece (padrão: todas). */
  portas?: readonly Porta[];
  /** Entradas e saídas fixas (exercício): não dá para criar, apagar nem renomear. */
  fixas?: boolean;
  /** Mostra a tabela-verdade (teoria). */
  tabela?: boolean;
}

export function EditorCircuito({ inicial, aoMudar, portas = PORTAS, fixas, tabela }: Props) {
  const [c, setC] = useState<Circuito>(() => { try { return lerCircuito(inicial); } catch { return { pecas: [] }; } });
  const [valores, setValores] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [ligando, setLigando] = useState<string | null>(null);
  const [modoTexto, setModoTexto] = useState(false);
  const [texto, setTexto] = useState(() => circuitoParaTexto(c));
  const [erroTexto, setErroTexto] = useState('');
  const svg = useRef<SVGSVGElement>(null);
  const arrasto = useRef<{ id: string; dx: number; dy: number; moveu: boolean } | null>(null);

  const mudar = (novo: Circuito) => {
    setC(novo);
    const t = circuitoParaTexto(novo);
    setTexto(t);
    aoMudar?.(t);
  };
  const vivos = useMemo(() => avaliarCircuito(c, valores, true), [c, valores]);
  const por = new Map(c.pecas.map((p) => [p.id, p]));

  const ponto = (e: { clientX: number; clientY: number }) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const largura = Math.max(420, ...c.pecas.map((p) => p.x + larg(p) + 40));
  const altura = Math.max(220, ...c.pecas.map((p) => p.y + ALT + 30));

  const novoId = (prefixo: string) => { let i = 1; while (por.has(`${prefixo}${i}`)) i++; return `${prefixo}${i}`; };
  const adicionar = (tipo: Porta | 'entrada' | 'saida') => {
    const id = tipo === 'entrada' ? novoId('E') : tipo === 'saida' ? novoId('S') : novoId('p');
    const x = tipo === 'entrada' ? 20 : tipo === 'saida' ? largura - 80 : largura / 2 - 30;
    const y = 20 + (c.pecas.length % 5) * 44;
    mudar({ pecas: [...c.pecas, { id, tipo, ligacoes: Array(PINOS[tipo]).fill(null), x, y }] });
    setSel(id);
  };
  const apagar = (id: string) => {
    mudar({ pecas: c.pecas.filter((p) => p.id !== id).map((p) => ({ ...p, ligacoes: p.ligacoes.map((l) => (l === id ? null : l)) })) });
    setSel(null);
  };
  const ligar = (alvo: string, k: number) => {
    const p = por.get(alvo)!;
    if (ligando && ligando !== alvo) {
      mudar({ pecas: c.pecas.map((q) => (q.id === alvo ? { ...q, ligacoes: q.ligacoes.map((l, i) => (i === k ? ligando : l)) } : q)) });
      setLigando(null);
    } else if (p.ligacoes[k] !== null) {
      mudar({ pecas: c.pecas.map((q) => (q.id === alvo ? { ...q, ligacoes: q.ligacoes.map((l, i) => (i === k ? null : l)) } : q)) });
    }
  };

  const descer = (e: PE, p: Peca) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const q = ponto(e);
    arrasto.current = { id: p.id, dx: q.x - p.x, dy: q.y - p.y, moveu: false };
  };
  const mover = (e: PE) => {
    const a = arrasto.current;
    if (!a) return;
    const q = ponto(e);
    const x = Math.max(0, Math.round(q.x - a.dx)), y = Math.max(0, Math.round(q.y - a.dy));
    const p = por.get(a.id)!;
    if (!a.moveu && Math.hypot(x - p.x, y - p.y) < 4) return;
    a.moveu = true;
    setC((atual) => ({ pecas: atual.pecas.map((r) => (r.id === a.id ? { ...r, x, y } : r)) }));
  };
  const subir = (p: Peca) => {
    const a = arrasto.current;
    arrasto.current = null;
    if (!a) return;
    if (a.moveu) { mudar(c); return; }
    if (ligando && p.tipo !== 'entrada' && p.tipo !== 'saida' && ligando !== p.id) {
      // clicou no corpo de uma porta enquanto ligava: liga no primeiro pino livre
      const k = p.ligacoes.indexOf(null);
      if (k >= 0) { ligar(p.id, k); return; }
    }
    if (p.tipo === 'entrada') setValores((v) => ({ ...v, [p.id]: v[p.id] ? 0 : 1 }));
    setSel(p.id);
  };

  const aplicarTexto = (t: string) => {
    setTexto(t);
    try {
      const novo = lerCircuito(t);
      if (fixas) {
        const mesmas = (a: string[], b: string[]) => a.join() === b.join();
        if (!mesmas(entradasDe(novo), entradasDe(c)) || !mesmas(saidasDe(novo), saidasDe(c))) {
          throw new ErroCircuito(`mantenha as entradas ${entradasDe(c).join(', ')} e as saídas ${saidasDe(c).join(', ')}`);
        }
      }
      setC(novo);
      setErroTexto('');
      aoMudar?.(t);
    } catch (e) {
      setErroTexto(e instanceof Error ? e.message : String(e));
    }
  };

  const classeValor = (v: 0 | 1 | null | undefined) => (v === 1 ? 'v1' : v === 0 ? 'v0' : 'vnull');
  const selecionada = sel ? por.get(sel) : undefined;
  const podeApagar = selecionada && !(fixas && (selecionada.tipo === 'entrada' || selecionada.tipo === 'saida'));
  const tab = useMemo(() => {
    if (!tabela) return null;
    try {
      const es = entradasDe(c), ss = saidasDe(c);
      return es.length && es.length <= 4 && ss.length ? { es, ss, t: tabelaDoCircuito(c, es, ss) } : null;
    } catch { return null; }
  }, [c, tabela]);

  return (
    <div className="circ">
      <div className="linha circ-paleta" role="toolbar" aria-label="Peças">
        {!fixas && <button className="botao pequeno" onClick={() => adicionar('entrada')}>+ Entrada</button>}
        {portas.map((p) => (
          <button key={p} className="botao pequeno" title={NOME_PORTA[p]} onClick={() => adicionar(p)}>+ {p.toUpperCase()}</button>
        ))}
        {!fixas && <button className="botao pequeno" onClick={() => adicionar('saida')}>+ Saída</button>}
        <span className="espaco" />
        {podeApagar && <button className="botao pequeno" onClick={() => apagar(selecionada.id)}>Apagar {selecionada.id}</button>}
        <button className="botao pequeno" aria-pressed={modoTexto} onClick={() => setModoTexto((m) => !m)}>{modoTexto ? 'Desenho' : 'Texto'}</button>
      </div>
      <p className="muted circ-ajuda" aria-live="polite">
        {ligando
          ? `Ligando a saída de ${ligando}: clique num pino de entrada (ou no fundo para cancelar).`
          : 'Arraste as peças. Clique num pino de saída (direita) e depois num de entrada (esquerda) para ligar; clique numa entrada para trocar 0/1.'}
      </p>

      {modoTexto ? (
        <div>
          <textarea className="circ-texto mono" rows={Math.max(6, texto.split('\n').length + 1)} value={texto} spellCheck={false}
            aria-label="Circuito como texto" onChange={(e) => aplicarTexto(e.target.value)} />
          <p className="muted" style={{ fontSize: 13, margin: '4px 0' }}>
            Uma peça por linha: <code>entrada A</code>, <code>p1 = nand A B</code>, <code>saida S = p1</code> (<code>-</code> = solto; <code>@ x,y</code> é a posição).
          </p>
          {erroTexto && <p className="erro" role="alert">{erroTexto}</p>}
        </div>
      ) : (
        <div className="circ-area">
          <svg ref={svg} viewBox={`0 0 ${largura} ${altura}`} style={{ width: largura, maxWidth: '100%' }} className="circ-svg"
            role="img" aria-label={`Circuito com ${c.pecas.length} peças`} onPointerMove={mover}
            onPointerDown={() => { setLigando(null); setSel(null); }}>
            {c.pecas.flatMap((p) => p.ligacoes.map((l, k) => {
              const f = l ? por.get(l) : undefined;
              if (!f) return null;
              const a = saidaPino(f), b = entradaPino(p, k);
              const meio = Math.max(20, (b.x - a.x) / 2);
              return <path key={`${p.id}-${k}`} className={`circ-fio ${classeValor(vivos.get(f.id))}`}
                d={`M${a.x},${a.y} C${a.x + meio},${a.y} ${b.x - meio},${b.y} ${b.x},${b.y}`} />;
            }))}
            {c.pecas.map((p) => {
              const v = vivos.get(p.id);
              return (
                <g key={p.id} className={`circ-peca ${classeValor(v)}${sel === p.id ? ' sel' : ''}`}>
                  <g transform={`translate(${p.x},${p.y})`} onPointerDown={(e) => descer(e, p)} onPointerUp={() => subir(p)}
                    style={{ cursor: 'grab' }}>
                    {p.tipo === 'entrada' || p.tipo === 'saida' ? (
                      <>
                        <rect width={44} height={ALT} rx={p.tipo === 'saida' ? 20 : 6} className="corpo" />
                        <text x={22} y={17} textAnchor="middle" className="nome">{p.id}</text>
                        <text x={22} y={33} textAnchor="middle" className="valor">{v ?? '?'}</text>
                      </>
                    ) : (
                      <g className="corpo"><Corpo tipo={p.tipo} /><text x={20} y={-4} textAnchor="middle" className="rotulo-porta">{p.id}</text></g>
                    )}
                  </g>
                  {p.tipo !== 'saida' && (
                    <circle cx={saidaPino(p).x} cy={saidaPino(p).y} r={6} className={`circ-pino${ligando === p.id ? ' ativo' : ''}`}
                      role="button" aria-label={`Saída de ${p.id}`}
                      onPointerDown={(e) => { e.stopPropagation(); setLigando(ligando === p.id ? null : p.id); }} />
                  )}
                  {p.ligacoes.map((l, k) => (
                    <circle key={k} cx={entradaPino(p, k).x} cy={entradaPino(p, k).y} r={6} className={`circ-pino${l ? ' ligado' : ''}`}
                      role="button" aria-label={`Entrada ${k + 1} de ${p.id}${l ? `, ligada em ${l}` : ''}`}
                      onPointerDown={(e) => { e.stopPropagation(); ligar(p.id, k); }} />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <ul className="circ-expressoes">
        {saidasDe(c).map((s) => <li key={s}><span className="mono">{s} = {expressaoDe(c, s)}</span></li>)}
      </ul>
      {tab && (
        <table className="circ-tabela mono">
          <thead><tr>{tab.es.map((e) => <th key={e}>{e}</th>)}{tab.ss.map((s) => <th key={s}>{s}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: 1 << tab.es.length }, (_, m) => (
              <tr key={m}>
                {tab.es.map((e, i) => <td key={e}>{(m >> (tab.es.length - 1 - i)) & 1}</td>)}
                {tab.ss.map((s) => <td key={s}><strong>{tab.t[s]![m]}</strong></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
