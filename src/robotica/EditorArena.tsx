// Editor de arena: desenhar e escrever mudam a mesma arena (o texto é a fonte da verdade, src/robotica/arena.ts). Cada
// ferramenta pede um ou dois cliques na grade; a linha recebe pontos até "Terminar" (ou Enter/duplo clique). Esc cancela.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArenaSvg } from './ArenaSvg';
import { distanciaAoSegmento, textoDaArena, type Arena, type Ponto } from './arena';
import { lerArenaSegura } from './SimuladorRobo';

const FERRAMENTAS = {
  parede: { nome: 'Parede', ajuda: 'clique no começo e no fim' },
  caixa: { nome: 'Caixa', ajuda: 'clique em dois cantos opostos' },
  linha: { nome: 'Linha', ajuda: 'clique em cada ponto; Enter ou duplo clique termina' },
  objeto: { nome: 'Objeto', ajuda: 'clique onde fica o objeto' },
  inicio: { nome: 'Início', ajuda: 'clique onde o robô começa (o ângulo fica no texto)' },
  chegada: { nome: 'Chegada', ajuda: 'clique no centro da chegada' },
  vaga: { nome: 'Vaga', ajuda: 'clique em dois cantos opostos' },
  apagar: { nome: 'Apagar', ajuda: 'clique perto de uma peça' },
} as const;
type Ferramenta = keyof typeof FERRAMENTAS;

const caixaDe = (a: Ponto, b: Ponto) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

/** Tira a peça mais perto do ponto (até 5 cm). Exportada para os testes. */
export function apagarPerto(a: Arena, p: Ponto): Arena {
  const perto: { d: number; tirar: () => Arena }[] = [
    ...a.paredes.map(([u, v], i) => ({ d: distanciaAoSegmento(p, u, v), tirar: () => ({ ...a, paredes: a.paredes.filter((_, k) => k !== i) }) })),
    ...a.linhas.map((l, i) => ({ d: Math.min(...l.slice(1).map((q, k) => distanciaAoSegmento(p, l[k]!, q))), tirar: () => ({ ...a, linhas: a.linhas.filter((_, k) => k !== i) }) })),
    ...a.caixas.map((c, i) => ({ d: p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h ? 0 : Infinity, tirar: () => ({ ...a, caixas: a.caixas.filter((_, k) => k !== i) }) })),
    ...a.objetos.map((o, i) => ({ d: Math.hypot(o.x - p.x, o.y - p.y), tirar: () => ({ ...a, objetos: a.objetos.filter((_, k) => k !== i) }) })),
    ...(a.chegada ? [{ d: Math.max(0, Math.hypot(a.chegada.x - p.x, a.chegada.y - p.y) - a.chegada.r), tirar: () => ({ ...a, chegada: null, objetivos: a.objetivos.filter((o) => o.tipo !== 'chegar') }) }] : []),
    ...(a.vaga ? [{ d: p.x >= a.vaga.x && p.x <= a.vaga.x + a.vaga.w && p.y >= a.vaga.y && p.y <= a.vaga.y + a.vaga.h ? 0.5 : Infinity, tirar: () => ({ ...a, vaga: null, objetivos: a.objetivos.filter((o) => o.tipo !== 'estacionar') }) }] : []),
  ];
  const m = perto.reduce<(typeof perto)[number] | null>((b, x) => (x.d < (b?.d ?? 5) ? x : b), null);
  return m ? m.tirar() : a;
}

export function EditorArena({ texto, aoMudar }: { texto: string; aoMudar: (t: string) => void }) {
  const { arena, erro } = useMemo(() => lerArenaSegura(texto), [texto]);
  const [ferr, setFerr] = useState<Ferramenta>('parede');
  const [grade, setGrade] = useState(5);
  const [pontos, setPontos] = useState<Ponto[]>([]);
  const [mouse, setMouse] = useState<Ponto | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const mudar = (a: Arena) => aoMudar(textoDaArena(a));
  const terminarLinha = () => {
    if (arena && pontos.length >= 2) mudar({ ...arena, linhas: [...arena.linhas, pontos] });
    setPontos([]);
  };
  useEffect(() => { setPontos([]); }, [ferr]);
  const teclas = useRef({ terminarLinha, cancelar: () => setPontos([]) });
  teclas.current = { terminarLinha, cancelar: () => setPontos([]) };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Escape') teclas.current.cancelar();
      if (e.key === 'Enter') teclas.current.terminarLinha();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  /** Ponto da arena (cm, y para cima) sob o ponteiro, preso à grade. */
  const ponto = (e: React.PointerEvent<SVGSVGElement>): Ponto | null => {
    const s = svg.current, m = s?.getScreenCTM();
    if (!s || !m || !arena) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const g = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v / grade) * grade));
    return { x: g(p.x, arena.largura), y: g(arena.altura - p.y, arena.altura) };
  };

  const clicar = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = ponto(e);
    if (!p || !arena) return;
    if (e.detail === 2 && ferr === 'linha') { terminarLinha(); return; }
    const dois = (fazer: (a: Ponto, b: Ponto) => Arena) => {
      if (!pontos.length) { setPontos([p]); return; }
      if (pontos[0]!.x !== p.x || pontos[0]!.y !== p.y) mudar(fazer(pontos[0]!, p));
      setPontos([]);
    };
    switch (ferr) {
      case 'parede': return dois((a, b) => ({ ...arena, paredes: [...arena.paredes, [a, b]] }));
      case 'caixa': return dois((a, b) => ({ ...arena, caixas: [...arena.caixas, caixaDe(a, b)] }));
      case 'vaga': return dois((a, b) => ({ ...arena, vaga: { ...caixaDe(a, b), ang: arena.vaga?.ang ?? 90 } }));
      case 'linha': setPontos([...pontos, p]); return;
      case 'objeto': return mudar({ ...arena, objetos: [...arena.objetos, p] });
      case 'inicio': return mudar({ ...arena, inicio: { ...arena.inicio, ...p } });
      case 'chegada': return mudar({ ...arena, chegada: { ...p, r: arena.chegada?.r ?? 10 } });
      case 'apagar': return mudar(apagarPerto(arena, p));
    }
  };

  const fim = mouse ?? pontos.at(-1);
  return (
    <div className="robo-editor">
      <div className="linha robo-ferramentas" role="toolbar" aria-label="Ferramentas da arena">
        {(Object.keys(FERRAMENTAS) as Ferramenta[]).map((f) => (
          <button key={f} className="botao pequeno" aria-pressed={ferr === f} onClick={() => setFerr(f)}>{FERRAMENTAS[f].nome}</button>
        ))}
        <label className="muted">Grade <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
          {[1, 5, 10, 20].map((g) => <option key={g} value={g}>{g} cm</option>)}
        </select></label>
        {ferr === 'linha' && pontos.length >= 2 && <button className="botao pequeno" onClick={terminarLinha}>Terminar a linha</button>}
      </div>
      <p className="muted robo-ajuda">{FERRAMENTAS[ferr].nome}: {FERRAMENTAS[ferr].ajuda}.{mouse && ` Ponteiro em (${mouse.x}, ${mouse.y}).`}</p>
      {arena && (
        <ArenaSvg arena={arena} rotulo="Arena em edição" svgRef={svg} className="editando"
          onPointerDown={clicar} onPointerMove={(e) => setMouse(ponto(e))}>
          {pontos.length > 0 && fim && (ferr === 'caixa' || ferr === 'vaga'
            ? <rect className="selecao" {...((c) => ({ x: c.x, y: c.y, width: c.w, height: c.h }))(caixaDe(pontos[0]!, fim))} />
            : <polyline className="selecao" points={[...pontos, fim].map((q) => `${q.x},${q.y}`).join(' ')} />)}
          {pontos.map((q, i) => <circle key={i} className="alca" cx={q.x} cy={q.y} r={1.2} />)}
        </ArenaSvg>
      )}
      <label className="robo-texto">
        <span>A arena em texto <span className="muted">(centímetros, y para cima)</span></span>
        <textarea value={texto} onChange={(e) => aoMudar(e.target.value)} spellCheck={false} rows={8} />
      </label>
      {erro && <p className="ard-erro" role="alert">{erro}</p>}
    </div>
  );
}
