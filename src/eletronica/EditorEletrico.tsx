// Editor de circuitos elétricos com simulação ao vivo: desenhar peças na grade (arrastando de um ponto a outro), ver
// as tensões (cor dos fios) e a corrente (pontos que andam), multímetro, ponta de prova e osciloscópio.
// O circuito é o texto de circuito.ts; a simulação é a de mna.ts (DC quando não há capacitor, indutor nem onda
// quadrada; transiente ao vivo quando há).
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react';
import {
  chave, cursor, ehLed, formatar, LED_MAX, lerCircuitoEletrico, lerValor, MODELOS_DIODO, NOME_TIPO, novaPeca, proximoNome,
  terminais, textoDoCircuito, UNIDADE, type Circuito, type Peca, type Ponto, type TipoPeca,
} from './circuito';
import { ErroSimulacao, passoPara, Simulacao, type Medida, type Solucao } from './mna';
import '../styles/eletronica.css';

const U = 20;

export type Ferramenta = 'selecionar' | 'ponta' | 'LED' | TipoPeca;
const FERRAMENTAS: { f: Ferramenta; nome: string; dica: string }[] = [
  { f: 'W', nome: 'Fio', dica: 'Arraste de um ponto a outro' },
  { f: 'V', nome: 'Fonte', dica: 'Fonte DC: o + fica onde você começa a arrastar' },
  { f: 'F', nome: 'Onda quadrada', dica: 'Liga e desliga (PWM): o + fica onde você começa' },
  { f: 'R', nome: 'Resistor', dica: '' },
  { f: 'C', nome: 'Capacitor', dica: '' },
  { f: 'L', nome: 'Indutor', dica: '' },
  { f: 'LED', nome: 'LED', dica: 'O anodo (+) fica onde você começa a arrastar' },
  { f: 'D', nome: 'Diodo', dica: 'O anodo (+) fica onde você começa a arrastar' },
  { f: 'S', nome: 'Chave', dica: 'Clique na chave para abrir e fechar' },
  { f: 'P', nome: 'Potenciômetro', dica: 'Arraste 4 pontos ou mais; o cursor fica do lado direito' },
  { f: 'Q', nome: 'Transistor', dica: 'Clique onde fica a base; coletor em cima, emissor embaixo, à direita' },
  { f: 'G', nome: 'Terra', dica: 'Clique num ponto: ele vira 0 V' },
  { f: 'N', nome: 'Rótulo', dica: 'Dá nome a um ponto (para medir V(nome))' },
];
const PREFIXO: Partial<Record<Ferramenta, string>> = { V: 'V', F: 'F', R: 'R', C: 'C', L: 'L', LED: 'LED', D: 'D', S: 'S', P: 'P', Q: 'Q' };
const ESCALAS = [1e-5, 1e-4, 1e-3, 1e-2, 0.1, 1, 10];

interface Props {
  inicial: string;
  aoMudar?: ((texto: string) => void) | undefined;
  /** Desenhar e mudar peças (padrão: sim). Sem isso ainda dá para virar chaves e mover cursores. */
  editavel?: boolean | undefined;
  /** Mostrar valores (multímetro, cores, corrente). false = só o desenho (exercícios de calcular). */
  medir?: boolean | undefined;
  /** Ferramentas da paleta (padrão: todas). */
  pecas?: Ferramenta[] | undefined;
  /** Segundos simulados por segundo de verdade. */
  escala?: number | undefined;
  extras?: ReactNode;
}

const reduzido = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function EditorEletrico({ inicial, aoMudar, editavel = true, medir = true, pecas, escala: escalaInicial, extras }: Props) {
  const [circ, setCirc] = useState<Circuito>(() => lerOuVazio(inicial));
  const [erroTexto, setErroTexto] = useState(() => erroDe(inicial));
  const [ferramenta, setFerramenta] = useState<Ferramenta>('selecionar');
  const [sel, setSel] = useState<number | null>(null);
  const [arrasto, setArrasto] = useState<{ de: Ponto; ate: Ponto } | null>(null);
  const [pontas, setPontas] = useState<Ponto[]>([]);
  const [modoTexto, setModoTexto] = useState(false);
  const [rodando, setRodando] = useState(true);
  const [tracos, setTracos] = useState<{ k: number; g: 'v' | 'i' }[]>([]);
  const dinamico = circ.pecas.some((p) => p.tipo === 'C' || p.tipo === 'L' || p.tipo === 'F');
  const [escala, setEscala] = useState(() => escalaInicial ?? escalaPadrao(circ));
  const [, setQuadro] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const fase = useRef(0);
  const amostras = useRef<{ t: number; v: number[] }[]>([]);
  const media = useRef<Medida[] | null>(null);

  // A simulação acompanha o circuito; mudar valores ou virar chaves mantém a carga dos capacitores.
  const simRef = useRef<Simulacao | null>(null);
  const [erroSim, setErroSim] = useState('');
  const sim = useMemo(() => {
    const s = new Simulacao(circ);
    if (simRef.current) s.herdar(simRef.current);
    return s;
  }, [circ]);
  simRef.current = sim;
  useEffect(() => {
    try {
      setErroSim('');
      if (!dinamico) sim.dc();
      else if (!sim.ultima) sim.passo(passoInicial(circ, escala));
    } catch (e) { setErroSim(e instanceof ErroSimulacao ? e.message : String(e)); }
    media.current = null;
    setQuadro((q) => q + 1);
  }, [sim, dinamico, circ, escala]);

  // Laço de animação: avança a simulação (se houver tempo) e os pontos da corrente.
  const animar = medir && !erroSim && (dinamico ? rodando : !reduzido());
  useEffect(() => {
    if (!animar) return;
    let ultimo = performance.now();
    let id = requestAnimationFrame(function quadro(agora) {
      const e = Math.min((agora - ultimo) / 1000, 0.05);
      ultimo = agora;
      try {
        if (dinamico && rodando) {
          const alvo = escala * e;
          const dt = passoInicial(circ, escala);
          const n = Math.min(400, Math.max(1, Math.round(alvo / dt)));
          const soma = circ.pecas.map(() => ({ v: 0, i: 0, p: 0 }));
          for (let k = 0; k < n; k++) {
            const s = sim.passo(alvo / n);
            s.medidas.forEach((m, j) => { soma[j]!.v += m.v; soma[j]!.i += m.i; soma[j]!.p += m.p; });
          }
          const ult = sim.ultima!;
          media.current = ult.medidas.map((m, j) => ({ ...m, v: soma[j]!.v / n, i: soma[j]!.i / n, p: soma[j]!.p / n }));
          if (tracos.length) {
            amostras.current.push({ t: sim.t, v: tracos.map((tr) => (tr.g === 'v' ? media.current![tr.k]?.v : media.current![tr.k]?.i) ?? 0) });
            const limite = sim.t - 4 * escala;
            while (amostras.current.length && amostras.current[0]!.t < limite) amostras.current.shift();
          }
        }
        if (!reduzido()) fase.current += e;
      } catch (err) {
        setErroSim(err instanceof ErroSimulacao ? err.message : String(err));
        return;
      }
      setQuadro((q) => q + 1);
      id = requestAnimationFrame(quadro);
    });
    return () => cancelAnimationFrame(id);
  }, [animar, dinamico, rodando, sim, escala, circ, tracos]);

  const sol: Solucao | null = erroSim ? null : sim.ultima;
  const medidas = media.current ?? sol?.medidas ?? [];

  const mudar = (novo: Circuito) => {
    setCirc(novo);
    const t = textoDoCircuito(novo);
    aoMudar?.(t);
    setErroTexto('');
  };
  const trocarPeca = (k: number, f: (p: Peca) => Peca) => mudar({ pecas: circ.pecas.map((p, j) => (j === k ? f(p) : p)) });
  const apagar = (k: number) => {
    setSel(null);
    setTracos((t) => t.filter((x) => x.k !== k).map((x) => (x.k > k ? { ...x, k: x.k - 1 } : x)));
    amostras.current = [];
    mudar({ pecas: circ.pecas.filter((_, j) => j !== k) });
  };

  // ---------- desenho com o ponteiro
  const pontoDoEvento = (e: { clientX: number; clientY: number }): Ponto => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: Math.round(q.x / U), y: Math.round(q.y / U) };
  };
  const desenhando = editavel && ferramenta !== 'selecionar' && ferramenta !== 'ponta';
  const umPonto = ferramenta === 'G' || ferramenta === 'N' || ferramenta === 'Q';
  const aoApertar = (e: PE<SVGSVGElement>) => {
    if (!desenhando && ferramenta !== 'ponta') return;
    const p = pontoDoEvento(e);
    if (ferramenta === 'ponta') { setPontas((ps) => (ps.length >= 2 ? [p] : [...ps, p])); return; }
    if (umPonto) {
      let nome = '';
      if (ferramenta === 'N') {
        nome = (prompt('Nome do rótulo (ex.: Vout, A, Vbase):', proximoNome(circ, 'A')) ?? '').trim();
        if (!/^[A-Za-z]\w*$/.test(nome) || circ.pecas.some((q) => q.nome === nome)) return;
      } else if (ferramenta === 'Q') nome = proximoNome(circ, 'Q');
      mudar({ pecas: [...circ.pecas, novaPeca(ferramenta as TipoPeca, nome, p)] });
      return;
    }
    svg.current!.setPointerCapture?.(e.pointerId);
    setArrasto({ de: p, ate: p });
  };
  const aoMover = (e: PE<SVGSVGElement>) => {
    if (!arrasto) return;
    const p = pontoDoEvento(e);
    const dx = p.x - arrasto.de.x, dy = p.y - arrasto.de.y;
    setArrasto({ de: arrasto.de, ate: Math.abs(dx) >= Math.abs(dy) ? { x: p.x, y: arrasto.de.y } : { x: arrasto.de.x, y: p.y } });
  };
  const aoSoltar = () => {
    if (!arrasto) return;
    setArrasto(null);
    const { de } = arrasto;
    let { ate } = arrasto;
    const dx = ate.x - de.x, dy = ate.y - de.y;
    let n = Math.abs(dx + dy);
    if (n === 0) return;
    const minimo = ferramenta === 'W' ? 1 : ferramenta === 'P' ? 4 : 2;
    if (n < minimo) n = minimo;
    if (ferramenta === 'P' && n % 2) n++;
    ate = { x: de.x + Math.sign(dx) * n, y: de.y + Math.sign(dy) * n };
    const tipo: TipoPeca = ferramenta === 'LED' ? 'D' : (ferramenta as TipoPeca);
    const p = novaPeca(tipo, tipo === 'W' ? '' : proximoNome(circ, PREFIXO[ferramenta]!), de, ate);
    if (ferramenta === 'LED') p.modelo = 'vermelho';
    if (tipo === 'R') p.valor = 220;
    mudar({ pecas: [...circ.pecas, p] });
    if (tipo !== 'W') setSel(circ.pecas.length);
  };
  const clicarPeca = (k: number, e: { stopPropagation(): void }) => {
    if (desenhando || ferramenta === 'ponta') return;
    e.stopPropagation();
    const p = circ.pecas[k]!;
    if (p.tipo === 'S' && medir) trocarPeca(k, (q) => ({ ...q, fechada: !q.fechada }));
    setSel(k);
  };

  // ---------- área desenhada
  const pts = circ.pecas.flatMap(terminais);
  if (arrasto) pts.push(arrasto.de, arrasto.ate);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  // A placa começa logo antes da peça mais à esquerda/acima: no celular, o circuito cabe sem rolar de lado.
  const min = { x: (xs.length ? Math.min(...xs) : 0) - 2, y: (ys.length ? Math.min(...ys) : 0) - 2 };
  const max = { x: Math.max(editavel ? 36 : 4, ...xs) + 3, y: Math.max(editavel ? 16 : 4, ...ys) + 3 };
  if (!editavel && pts.length) { min.x = Math.min(...xs) - 3; min.y = Math.min(...ys) - 3; max.x = Math.max(...xs) + 4; max.y = Math.max(...ys) + 3; }
  const larg = (max.x - min.x) * U, alt = (max.y - min.y) * U;
  const vmax = Math.max(1, ...[...(sol?.tensoes.values() ?? [])].map(Math.abs));
  const tensao = (p: Ponto) => (medir && sol ? sol.tensoes.get(chave(p)) ?? 0 : null);

  const selPeca = sel !== null ? circ.pecas[sel] : undefined;
  const contagem = new Map<string, number>();
  for (const p of circ.pecas) for (const q of terminais(p)) contagem.set(chave(q), (contagem.get(chave(q)) ?? 0) + 1);

  const paleta = FERRAMENTAS.filter((x) => !pecas || pecas.includes(x.f));
  const dicaAtual = FERRAMENTAS.find((x) => x.f === ferramenta)?.dica;

  return (
    <div className="el-editor">
      {(editavel || medir) && (
        <div className="el-barra" role="toolbar" aria-label="Ferramentas do circuito">
          {editavel && <button className="botao pequeno" aria-pressed={ferramenta === 'selecionar'} onClick={() => setFerramenta('selecionar')}>Selecionar</button>}
          {medir && <button className="botao pequeno" aria-pressed={ferramenta === 'ponta'} onClick={() => { setFerramenta('ponta'); setPontas([]); }} title="Clique em dois pontos para medir a tensão entre eles">Ponta de prova</button>}
          {editavel && <span className="el-sep" />}
          {editavel && paleta.map((x) => (
            <button key={x.f} className="botao pequeno" aria-pressed={ferramenta === x.f} onClick={() => { setFerramenta(x.f); setSel(null); }}>{x.nome}</button>
          ))}
          {extras}
        </div>
      )}
      {dicaAtual && desenhando && <p className="el-dica muted">{dicaAtual}</p>}
      <div className="el-placa-rolagem" tabIndex={editavel ? 0 : undefined} aria-label={editavel ? 'Área de desenho (Delete apaga a peça selecionada)' : undefined}
        onKeyDown={(e) => { if (editavel && sel !== null && (e.key === 'Delete' || e.key === 'Backspace')) apagar(sel); }}>
        <svg ref={svg} className={`el-placa${desenhando || ferramenta === 'ponta' ? ' el-desenhando' : ''}${editavel ? ' el-grade' : ''}`}
          viewBox={`${min.x * U} ${min.y * U} ${larg} ${alt}`} width={editavel ? larg : undefined}
          style={editavel ? { minWidth: larg } : { maxWidth: larg * 1.3 }}
          role="img" aria-label={descricaoAcessivel(circ)}
          onPointerDown={aoApertar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={() => setArrasto(null)}
          onClick={() => { if (!desenhando && ferramenta === 'selecionar') setSel(null); }}>
          {circ.pecas.map((p, k) => (
            <DesenhoPeca key={k} p={p} m={medir ? medidas[k] : undefined} tensao={tensao} vmax={vmax} fase={medir ? fase.current : null}
              selecionada={sel === k} aoClicar={(e) => clicarPeca(k, e)} />
          ))}
          {[...contagem].filter(([, n]) => n >= 3).map(([k]) => {
            const [x, y] = k.split(',').map(Number);
            return <circle key={k} className="el-juncao" cx={x! * U} cy={y! * U} r={3.5} />;
          })}
          {arrasto && <line className="el-previa" x1={arrasto.de.x * U} y1={arrasto.de.y * U} x2={arrasto.ate.x * U} y2={arrasto.ate.y * U} />}
          {pontas.map((p, i) => <circle key={i} className="el-ponta" cx={p.x * U} cy={p.y * U} r={6}><title>Ponta {i ? 'preta (−)' : 'vermelha (+)'}</title></circle>)}
        </svg>
      </div>

      {medir && sol && sol.avisos.length > 0 && <ul className="el-avisos">{sol.avisos.map((a) => <li key={a}>⚠ {a}</li>)}</ul>}
      {erroSim && <p className="erro">{erroSim}</p>}

      {(medir || editavel) && (
        <div className="el-lado">
          {medir && dinamico && (
            <div className="el-tempo">
              <button className="botao pequeno" onClick={() => setRodando((r) => !r)}>{rodando ? '⏸ Pausar' : '▶ Continuar'}</button>
              <button className="botao pequeno" onClick={() => { simRef.current = null; amostras.current = []; setCirc({ pecas: [...circ.pecas] }); }} title="Descarrega os capacitores e volta o tempo a zero">⟲ t = 0</button>
              <label>Velocidade{' '}
                <select value={escala} onChange={(e) => { setEscala(Number(e.target.value)); amostras.current = []; }}>
                  {ESCALAS.map((s) => <option key={s} value={s}>{formatar(s, 's')} por segundo</option>)}
                </select>
              </label>
              <span className="mono">t = {formatar(sol?.t ?? 0, 's')}</span>
            </div>
          )}
          {medir && ferramenta === 'ponta' && (
            <div className="el-multimetro">
              <div className="el-visor">{pontas.length === 2 && sol ? formatar((tensao(pontas[0]!) ?? 0) - (tensao(pontas[1]!) ?? 0), 'V') : '— V'}</div>
              <p className="muted">{pontas.length < 2 ? `Clique no ponto ${pontas.length ? 'da ponta preta (−)' : 'da ponta vermelha (+)'}.` : 'Tensão entre a ponta vermelha e a preta.'}</p>
            </div>
          )}
          {selPeca && (
            <PainelPeca p={selPeca} m={medir ? medidas[sel!] : undefined} editavel={editavel} medir={medir}
              aoMudar={(f) => trocarPeca(sel!, f)} aoApagar={() => apagar(sel!)}
              tracos={tracos.filter((t) => t.k === sel).map((t) => t.g)} dinamico={dinamico}
              aoTraco={(g) => {
                amostras.current = [];
                setTracos((t) => (t.some((x) => x.k === sel && x.g === g) ? t.filter((x) => !(x.k === sel && x.g === g)) : [...t, { k: sel!, g }].slice(-2)));
              }} />
          )}
          {medir && dinamico && tracos.length > 0 && <Osciloscopio amostras={amostras.current} tracos={tracos.map((t) => `${t.g === 'v' ? 'V' : 'I'}(${circ.pecas[t.k]?.nome ?? '?'})`)} janela={4 * escala} t={sol?.t ?? 0} />}
          {editavel && (
            <details className="el-texto" open={modoTexto} onToggle={(e) => setModoTexto((e.target as HTMLDetailsElement).open)}>
              <summary>O circuito em texto</summary>
              {modoTexto && <TextoDoCircuito circ={circ} erro={erroTexto} aoMudar={(t) => {
                try {
                  const c = lerCircuitoEletrico(t);
                  setErroTexto('');
                  setCirc(c);
                  aoMudar?.(t);
                } catch (e) { setErroTexto(e instanceof Error ? e.message : String(e)); }
              }} />}
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function TextoDoCircuito({ circ, erro, aoMudar }: { circ: Circuito; erro: string; aoMudar: (t: string) => void }) {
  const [t, setT] = useState(() => textoDoCircuito(circ));
  return (
    <>
      <textarea className="el-textarea mono" value={t} spellCheck={false} rows={Math.min(16, t.split('\n').length + 1)}
        aria-label="Texto do circuito" onChange={(e) => { setT(e.target.value); aoMudar(e.target.value); }} />
      {erro && <p className="erro">{erro}</p>}
      <p className="muted el-ajuda">Uma peça por linha: <code>R R1 2,4 6,4 220</code> (tipo, nome, pontos da grade, valor).
        Para circuitos maiores, experimente o <a href="https://www.falstad.com/circuit/circuitjs.html" target="_blank" rel="noreferrer">CircuitJS (Falstad) ↗</a>.</p>
    </>
  );
}

// ------------------------------------------------------------------ peças

function PainelPeca({ p, m, editavel, medir, aoMudar, aoApagar, tracos, dinamico, aoTraco }: {
  p: Peca; m: Medida | undefined; editavel: boolean; medir: boolean; aoMudar: (f: (p: Peca) => Peca) => void; aoApagar: () => void;
  tracos: ('v' | 'i')[]; dinamico: boolean; aoTraco: (g: 'v' | 'i') => void;
}) {
  const nome = p.tipo === 'D' ? (MODELOS_DIODO[p.modelo]?.nome ?? 'diodo') : NOME_TIPO[p.tipo];
  const u = UNIDADE[p.tipo];
  return (
    <div className="el-multimetro">
      <h3>{p.nome || nome} <span className="muted">— {nome}</span></h3>
      {medir && m && p.tipo !== 'G' && p.tipo !== 'N' && p.tipo !== 'W' && (
        <>
          <div className="el-visor">{formatar(m.i, 'A')}</div>
          <table className="el-tabela">
            <tbody>
              <tr><th>{p.tipo === 'Q' ? 'Vce' : 'Tensão'}</th><td>{formatar(m.v, 'V')}</td></tr>
              <tr><th>{p.tipo === 'Q' ? 'Ic' : 'Corrente'}</th><td>{formatar(m.i, 'A')}</td></tr>
              <tr><th>Potência</th><td>{formatar(m.p, 'W')}</td></tr>
              {m.vbe !== undefined && <tr><th>Vbe</th><td>{formatar(m.vbe, 'V')}</td></tr>}
              {m.ib !== undefined && <tr><th>Ib</th><td>{formatar(m.ib, 'A')}</td></tr>}
              {m.estado && <tr><th>Estado</th><td>{m.estado}</td></tr>}
            </tbody>
          </table>
        </>
      )}
      {u && editavel && (p.tipo === 'R' || p.tipo === 'C' || p.tipo === 'L') && (
        <CampoValor rotulo="Valor" valor={p.valor} unidade={u} aoMudar={(v) => aoMudar((q) => ({ ...q, valor: v }))} />
      )}
      {(p.tipo === 'V' || p.tipo === 'F') && editavel && (
        <CampoValor rotulo={p.tipo === 'F' ? 'Amplitude' : 'Tensão'} valor={p.valor} unidade="V" permiteZero aoMudar={(v) => aoMudar((q) => ({ ...q, valor: v }))} />
      )}
      {p.tipo === 'F' && editavel && (
        <>
          <CampoValor rotulo="Frequência" valor={p.freq} unidade="Hz" aoMudar={(v) => aoMudar((q) => ({ ...q, freq: v }))} />
          <label className="el-campo">Ciclo de trabalho {Math.round(p.ciclo * 100)}%
            <input type="range" min={0} max={100} value={Math.round(p.ciclo * 100)} onChange={(e) => aoMudar((q) => ({ ...q, ciclo: Number(e.target.value) / 100 }))} />
          </label>
        </>
      )}
      {p.tipo === 'P' && (
        <>
          {editavel && <CampoValor rotulo="Resistência total" valor={p.valor} unidade="Ω" aoMudar={(v) => aoMudar((q) => ({ ...q, valor: v }))} />}
          <label className="el-campo">Cursor {Math.round(p.posicao * 100)}%
            <input type="range" min={0} max={100} value={Math.round(p.posicao * 100)} onChange={(e) => aoMudar((q) => ({ ...q, posicao: Number(e.target.value) / 100 }))} />
          </label>
        </>
      )}
      {p.tipo === 'D' && editavel && (
        <label className="el-campo">Modelo{' '}
          <select value={p.modelo} onChange={(e) => aoMudar((q) => ({ ...q, modelo: e.target.value }))}>
            {Object.entries(MODELOS_DIODO).map(([k, v]) => <option key={k} value={k}>{v.nome} ({String(v.vf).replace('.', ',')} V)</option>)}
          </select>
        </label>
      )}
      {p.tipo === 'S' && (
        <button className="botao pequeno" onClick={() => aoMudar((q) => ({ ...q, fechada: !q.fechada }))}>{p.fechada ? 'Abrir a chave' : 'Fechar a chave'}</button>
      )}
      {p.tipo === 'Q' && editavel && <CampoValor rotulo="Ganho β" valor={p.valor} unidade="" aoMudar={(v) => aoMudar((q) => ({ ...q, valor: v }))} />}
      <div className="linha" style={{ gap: 6, marginTop: 6 }}>
        {medir && dinamico && p.tipo !== 'G' && p.tipo !== 'N' && (['v', 'i'] as const).map((g) => (
          <button key={g} className="botao pequeno" aria-pressed={tracos.includes(g)} onClick={() => aoTraco(g)}>
            {g === 'v' ? 'Tensão' : 'Corrente'} no osciloscópio
          </button>
        ))}
        {editavel && <button className="botao pequeno" onClick={aoApagar}>Apagar</button>}
      </div>
    </div>
  );
}

function CampoValor({ rotulo, valor, unidade, aoMudar, permiteZero }: { rotulo: string; valor: number; unidade: string; aoMudar: (v: number) => void; permiteZero?: boolean }) {
  const [t, setT] = useState(() => formatar(valor, unidade).replace(/\s/g, ''));
  const [erro, setErro] = useState(false);
  useEffect(() => { setT(formatar(valor, unidade).replace(/\s/g, '')); }, [valor, unidade]);
  const aplicar = () => {
    const v = lerValor(t);
    const ok = v !== null && (permiteZero ? Number.isFinite(v) : v > 0);
    setErro(!ok);
    if (ok && v !== valor) aoMudar(v);
  };
  return (
    <label className="el-campo">{rotulo}{' '}
      <input className="mono" value={t} size={9} aria-invalid={erro} onChange={(e) => setT(e.target.value)} onBlur={aplicar}
        onKeyDown={(e) => { if (e.key === 'Enter') aplicar(); }} />
      {erro && <span className="erro"> use um valor como 220, 4k7, 100u</span>}
    </label>
  );
}

function corTensao(v: number | null, vmax: number): string | undefined {
  if (v === null) return undefined;
  const f = Math.max(-1, Math.min(1, v / vmax));
  return `color-mix(in srgb, var(${f >= 0 ? '--tensao-pos' : '--tensao-neg'}) ${Math.round(Math.abs(f) * 100)}%, var(--tensao-zero))`;
}

/** Velocidade dos pontos (px/s): cresce com o logaritmo da corrente; para abaixo de 1 µA. */
function velocidade(i: number): number {
  const a = Math.abs(i);
  if (a < 1e-6) return 0;
  return Math.sign(i) * Math.min(160, 18 * Math.log10(a / 1e-6) + 12);
}

function DesenhoPeca({ p, m, tensao, vmax, fase, selecionada, aoClicar }: {
  p: Peca; m: Medida | undefined; tensao: (p: Ponto) => number | null; vmax: number; fase: number | null;
  selecionada: boolean; aoClicar: (e: { stopPropagation(): void }) => void;
}) {
  const ax = p.a.x * U, ay = p.a.y * U;
  const cor = (q: Ponto) => corTensao(tensao(q), vmax);
  const rotulo = (x: number, y: number, txt: string, classe = 'el-nome') => <text className={classe} x={x} y={y}>{txt}</text>;
  if (p.tipo === 'G') {
    return (
      <g className="el-peca" onClick={aoClicar}>
        <path className="el-simbolo" d={`M${ax} ${ay}v8M${ax - 12} ${ay + 8}h24M${ax - 7} ${ay + 13}h14M${ax - 2} ${ay + 18}h4`} />
        <rect className="el-alvo" x={ax - 14} y={ay - 2} width={28} height={24} />
      </g>
    );
  }
  if (p.tipo === 'N') {
    const v = tensao(p.a);
    return (
      <g className="el-peca" onClick={aoClicar}>
        <circle className="el-rotulo-ponto" cx={ax} cy={ay} r={3} />
        {rotulo(ax + 6, ay - 6, v === null ? p.nome : `${p.nome} = ${formatar(v, 'V')}`, 'el-rotulo')}
        <rect className="el-alvo" x={ax - 6} y={ay - 20} width={70} height={26} />
      </g>
    );
  }
  if (p.tipo === 'Q') {
    const [, c, e] = terminais(p);
    const bx = ax + U, cx = c!.x * U, cy = c!.y * U, ex = e!.x * U, ey = e!.y * U;
    return (
      <g className={`el-peca${selecionada ? ' el-sel' : ''}`} onClick={aoClicar}>
        <circle className="el-corpo" cx={ax + 26} cy={ay} r={22} />
        <path className="el-fio" style={{ stroke: cor(p.a) }} d={`M${ax} ${ay}H${bx}`} />
        <path className="el-simbolo" d={`M${bx} ${ay - 12}V${ay + 12}`} strokeWidth={3} />
        <path className="el-fio" style={{ stroke: cor(c!) }} d={`M${bx} ${ay - 6}L${cx} ${ay - 18}V${cy}`} />
        <path className="el-fio" style={{ stroke: cor(e!) }} d={`M${bx} ${ay + 6}L${ex} ${ay + 18}V${ey}`} />
        <path className="el-seta" d={`M${ex - 9} ${ay + 11}L${ex} ${ay + 18}L${ex - 10} ${ay + 20}Z`} />
        {rotulo(ax + 4, ay - 26, p.nome)}
        <rect className="el-alvo" x={ax - 4} y={cy - 4} width={cx - ax + 10} height={ey - cy + 8} />
      </g>
    );
  }
  const bx = p.b.x * U, by = p.b.y * U;
  const L = Math.hypot(bx - ax, by - ay);
  const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const c = L / 2;
  const hw = p.tipo === 'W' ? 0 : Math.min(18, c - 2);
  const vertical = Math.abs(by - ay) > Math.abs(bx - ax);
  const corpo = simbolo(p, c, hw, m);
  // Pontos da corrente: andam de a para b com a corrente medida.
  const pontos: number[] = [];
  if (fase !== null && m && p.tipo !== 'P') {
    const vel = velocidade(m.i);
    if (vel) {
      const off = (((fase * vel) % 16) + 16) % 16;
      for (let s = off; s < L; s += 16) pontos.push(s);
    }
  }
  const valorTxt = textoDoValor(p);
  const brilho = ehLed(p) && m ? Math.max(0, Math.min(1, m.i / LED_MAX)) : 0;
  return (
    <g className={`el-peca${selecionada ? ' el-sel' : ''}`} onClick={aoClicar}>
      <g transform={`translate(${ax} ${ay}) rotate(${ang})`}>
        {p.tipo === 'W'
          ? <line className="el-fio" style={{ stroke: cor(p.a) }} x1={0} y1={0} x2={L} y2={0} />
          : <>
            <line className="el-fio" style={{ stroke: cor(p.a) }} x1={0} y1={0} x2={c - hw} y2={0} />
            <line className="el-fio" style={{ stroke: cor(p.b) }} x1={c + hw} y1={0} x2={L} y2={0} />
          </>}
        {ehLed(p) && brilho > 0.02 && <circle className="el-brilho" cx={c} cy={0} r={14 + 12 * brilho} style={{ fill: MODELOS_DIODO[p.modelo]!.cor, opacity: 0.15 + 0.45 * brilho }} />}
        {corpo}
        {p.tipo === 'P' && (
          <>
            <line className="el-fio" style={{ stroke: cor(cursor(p)) }} x1={c} y1={2 * U} x2={c} y2={9} />
            <path className="el-seta" d={`M${c - 5} 16L${c} 8L${c + 5} 16Z`} />
          </>
        )}
        {pontos.map((s) => <circle key={s} className="el-corrente" cx={s} cy={0} r={2.6} />)}
        <line className="el-alvo" x1={0} y1={0} x2={L} y2={0} />
      </g>
      {p.nome && (
        <text className="el-nome" x={(ax + bx) / 2 + (vertical ? 16 : 0)} y={(ay + by) / 2 + (vertical ? -4 : -16)} textAnchor={vertical ? 'start' : 'middle'}>{p.nome}</text>
      )}
      {valorTxt && (
        <text className="el-valor" x={(ax + bx) / 2 + (vertical ? 16 : 0)} y={(ay + by) / 2 + (vertical ? 10 : 24)} textAnchor={vertical ? 'start' : 'middle'}>{valorTxt}</text>
      )}
    </g>
  );
}

function textoDoValor(p: Peca): string {
  switch (p.tipo) {
    case 'R': return formatar(p.valor, 'Ω');
    case 'C': return formatar(p.valor, 'F');
    case 'L': return formatar(p.valor, 'H');
    case 'V': return formatar(p.valor, 'V');
    case 'F': return `${formatar(p.valor, 'V')} ${formatar(p.freq, 'Hz')} ${Math.round(p.ciclo * 100)}%`;
    case 'P': return formatar(p.valor, 'Ω');
    case 'D': return p.modelo === 'diodo' ? '' : p.modelo;
    case 'S': return p.fechada ? 'fechada' : 'aberta';
    default: return '';
  }
}

/** O símbolo no referencial da peça (de 0 a L no eixo x; centro em c, meia largura hw). */
function simbolo(p: Peca, c: number, hw: number, m: Medida | undefined): ReactNode {
  switch (p.tipo) {
    case 'R': case 'P': return <rect className="el-corpo" x={c - hw} y={-6} width={2 * hw} height={12} rx={1.5} />;
    case 'C': return <path className="el-simbolo" strokeWidth={2.4} d={`M${c - 4} -12V12M${c + 4} -12V12M${c - hw} 0H${c - 4}M${c + 4} 0H${c + hw}`} />;
    case 'L': {
      const r = hw / 4;
      return <path className="el-simbolo" fill="none" d={`M${c - hw} 0` + ` a${r} ${r} 0 0 1 ${2 * r} 0`.repeat(4)} />;
    }
    case 'V': return (
      <>
        <path className="el-simbolo" d={`M${c - hw} 0H${c - 3}M${c + 4} 0H${c + hw}`} />
        <path className="el-simbolo" strokeWidth={2.4} d={`M${c - 3} -14V14`} />
        <path className="el-simbolo" strokeWidth={4} d={`M${c + 4} -7V7`} />
        <text className="el-mais" x={c - 14} y={-10}>+</text>
      </>
    );
    case 'F': return (
      <>
        <circle className="el-corpo" cx={c} cy={0} r={Math.min(13, hw)} />
        <path className="el-simbolo" fill="none" d={`M${c - 8} 4H${c - 4}V-4H${c}V4H${c + 4}V-4H${c + 8}`} />
        <text className="el-mais" x={c - 20} y={-10}>+</text>
      </>
    );
    case 'D': {
      const led = p.modelo !== 'diodo';
      return (
        <>
          <path className={led ? 'el-corpo el-led' : 'el-corpo'} style={led ? { fill: MODELOS_DIODO[p.modelo]!.cor } : undefined}
            d={`M${c - 8} -9L${c - 8} 9L${c + 7} 0Z`} />
          <path className="el-simbolo" strokeWidth={2.2} d={`M${c + 7} -9V9M${c - hw} 0H${c - 8}M${c + 7} 0H${c + hw}`} />
          {led && <path className="el-simbolo" fill="none" d={`M${c - 2} -11l5 -7m-3 0h3v3M${c + 4} -9l5 -7m-3 0h3v3`} />}
          {m && m.estado === 'conduz' && !led && <title>conduzindo</title>}
        </>
      );
    }
    case 'S': {
      const x0 = c - Math.min(14, hw), x1 = c + Math.min(14, hw);
      return (
        <>
          <circle className="el-terminal" cx={x0} cy={0} r={2.8} />
          <circle className="el-terminal" cx={x1} cy={0} r={2.8} />
          <line className="el-simbolo" strokeWidth={2.2} x1={x0} y1={0} x2={p.fechada ? x1 : x1 - 3} y2={p.fechada ? 0 : -13} />
        </>
      );
    }
    default: return null;
  }
}

function Osciloscopio({ amostras, tracos, janela, t }: { amostras: { t: number; v: number[] }[]; tracos: string[]; janela: number; t: number }) {
  const W = 300, H = 130;
  const ini = t - janela;
  return (
    <div className="el-scope">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Osciloscópio: ${tracos.join(' e ')}`}>
        <path className="el-scope-grade" d={`M0 ${H / 4}H${W}M0 ${H / 2}H${W}M0 ${(3 * H) / 4}H${W}M${W / 4} 0V${H}M${W / 2} 0V${H}M${(3 * W) / 4} 0V${H}`} />
        {tracos.map((nome, j) => {
          const vals = amostras.map((a) => a.v[j] ?? 0);
          let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
          if (hi - lo < 1e-12) { hi += 1; lo -= 1; }
          const y = (v: number) => H - 8 - ((v - lo) / (hi - lo)) * (H - 16);
          const d = amostras.map((a, i) => `${i ? 'L' : 'M'}${(((a.t - ini) / janela) * W).toFixed(1)} ${y(a.v[j] ?? 0).toFixed(1)}`).join('');
          const unidade = nome.startsWith('V') ? 'V' : 'A';
          return (
            <g key={nome} className={`el-traco-${j}`}>
              <path d={d} />
              <text x={4 + j * 150} y={12}>{nome}: {formatar(lo, unidade)} a {formatar(hi, unidade)}</text>
            </g>
          );
        })}
        <text className="el-scope-escala" x={W - 4} y={H - 4} textAnchor="end">{formatar(janela / 4, 's')}/div</text>
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------ utilidades

function lerOuVazio(t: string): Circuito {
  try { return lerCircuitoEletrico(t); } catch { return { pecas: [] }; }
}
function erroDe(t: string): string {
  try { lerCircuitoEletrico(t); return ''; } catch (e) { return e instanceof Error ? e.message : String(e); }
}

/** Velocidade padrão: 4 períodos por segundo com onda quadrada; senão, 1 s por segundo (as lições usam τ ≈ 1 s). */
function escalaPadrao(c: Circuito): number {
  const f = c.pecas.filter((p) => p.tipo === 'F').map((p) => p.freq);
  if (f.length) {
    const alvo = 4 / Math.min(...f);
    return ESCALAS.find((s) => s >= alvo * 0.99) ?? 10;
  }
  return 1;
}

function passoInicial(c: Circuito, escala: number): number {
  return Math.min(escala / 600, passoPara(c, escala));
}

function descricaoAcessivel(c: Circuito): string {
  const partes = c.pecas.filter((p) => p.tipo !== 'W' && p.tipo !== 'G').map((p) => {
    const v = textoDoValor(p);
    return `${p.nome} (${p.tipo === 'D' ? MODELOS_DIODO[p.modelo]!.nome : NOME_TIPO[p.tipo]}${v ? ` ${v}` : ''})`;
  });
  return partes.length ? `Circuito com ${partes.join(', ')}` : 'Circuito vazio';
}
