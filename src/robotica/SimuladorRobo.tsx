// O robô na arena: roda o sketch no modo rápido (o relógio simulado, até cumprir os objetivos ou acabar o tempo) e depois
// mostra o replay com o rastro, os sensores e os objetivos. Usado na página #/robotica, no bloco :::robo e no exercício.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Carregando, useExecucao } from '../components/useExecucao';
import { MonitorSerial } from '../arduino/MonitorSerial';
import type { RunResult } from '../runners/types';
import { ArenaSvg } from './ArenaSvg';
import { ErroArena, descreverObjetivo, lerArena, type Arena } from './arena';

interface Props {
  codigo: () => string;
  arena: string;
  /** Cada incremento roda de novo (botão de fora ou Ctrl+Enter no editor). */
  pedidoRodar: number;
  aoResultado?: (r: RunResult | null) => void;
}

const VELOCIDADES = [0.5, 1, 2, 4];
const QUADRO_S = 0.02;
const seg = (t: number) => `${t.toFixed(1).replace('.', ',')} s`;
const movimentoReduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function lerArenaSegura(texto: string): { arena: Arena | null; erro: string } {
  try { return { arena: lerArena(texto), erro: '' }; } catch (e) {
    return { arena: null, erro: e instanceof ErroArena ? e.message : String(e) };
  }
}

export function SimuladorRobo({ codigo, arena: texto, pedidoRodar, aoResultado }: Props) {
  const { arena, erro } = useMemo(() => lerArenaSegura(texto), [texto]);
  const exec = useExecucao('arduino');
  const [r, setR] = useState<RunResult | null>(null);
  const [quadro, setQuadro] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState(1);
  const [serial, setSerial] = useState('');
  const rastro = r?.robo ?? null;
  const total = rastro ? rastro.quadros.length - 1 : 0;

  // Rodar: um pedido novo descarta o resultado anterior (a arena ou o sketch mudaram).
  useEffect(() => {
    if (!pedidoRodar || !arena) return;
    let vivo = true;
    setTocando(false);
    void exec.executar(codigo(), texto, 20000).then((res) => {
      if (!vivo) return;
      setR(res);
      setSerial(res?.stdout ?? '');
      aoResultado?.(res);
      const fim = (res?.robo?.quadros.length ?? 1) - 1;
      if (movimentoReduzido()) setQuadro(fim); else { setQuadro(0); setTocando(fim > 0); }
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidoRodar]);

  // A arena mudou: o replay antigo não vale mais.
  useEffect(() => { setR(null); setQuadro(0); setTocando(false); }, [texto]);

  // Replay: o tempo simulado anda com o relógio da página, na velocidade escolhida, e para no fim.
  const base = useRef({ real: 0, quadro: 0 });
  useEffect(() => {
    if (!tocando) return;
    base.current = { real: performance.now(), quadro };
    let id = 0;
    const f = (agora: number) => {
      const q = Math.min(total, base.current.quadro + Math.floor(((agora - base.current.real) / 1000) * vel / QUADRO_S));
      setQuadro(q);
      if (q >= total) setTocando(false); else id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tocando, vel]);

  if (!arena) return <p className="ard-erro" role="alert">Arena: {erro}</p>;
  const q = rastro?.quadros[quadro];
  const tocar = () => { if (quadro >= total) setQuadro(0); setTocando((t) => !t); };

  return (
    <div className="robo-simulador">
      <ArenaSvg arena={arena} rastro={rastro} quadro={quadro}
        rotulo={rastro ? `Arena com o robô em ${seg(q?.t ?? 0)} e o rastro do percurso` : 'Arena com o robô na posição inicial'} />
      {exec.carregando && <Carregando progresso={exec.carregando} />}
      {exec.erroCarga && <p className="ard-erro" role="alert">{exec.erroCarga}</p>}
      {exec.rodando && !exec.carregando && <p className="muted robo-status" role="status">Compilando e simulando…</p>}
      {r && r.status !== 'ok' && <pre className="saida erro" role="alert">{r.stderr || 'O sketch não compilou.'}</pre>}
      {rastro && (
        <>
          <div className="robo-replay linha">
            <button className="botao pequeno" onClick={tocar} aria-label={tocando ? 'Pausar o replay' : 'Tocar o replay'}>{tocando ? '⏸' : '▶'}</button>
            <input type="range" min={0} max={total} value={quadro} aria-label="Instante do replay"
              onChange={(e) => { setTocando(false); setQuadro(Number(e.target.value)); }} />
            <span className="robo-tempo">{seg(q?.t ?? 0)} de {seg(rastro.duracao)}</span>
            <select aria-label="Velocidade do replay" value={vel} onChange={(e) => setVel(Number(e.target.value))}>
              {VELOCIDADES.map((v) => <option key={v} value={v}>{String(v).replace('.', ',')}×</option>)}
            </select>
          </div>
          <div className="robo-paineis">
            <section aria-label="Objetivos">
              <h3>Objetivos</h3>
              <ul className="robo-objetivos">
                {rastro.objetivos.map((o, i) => (
                  <li key={i} data-ok={o.ok}>
                    <span className="robo-marca" aria-hidden>{o.ok ? '✓' : '✗'}</span>
                    <span>{descreverObjetivo(o.objetivo, arena)}<br /><span className="muted">{o.detalhe}</span></span>
                    {o.t !== null && <button className="botao pequeno" onClick={() => { setTocando(false); setQuadro(Math.min(total, Math.round(o.t! / QUADRO_S))); }}>ver</button>}
                  </li>
                ))}
                {!rastro.objetivos.length && <li className="muted">Esta arena não tem objetivos: é só para testar.</li>}
              </ul>
            </section>
            {q && (
              <section aria-label="Sensores neste instante">
                <h3>Sensores em {seg(q.t)}</h3>
                <div className="robo-barras">
                  {q.linha.map((v, i) => (
                    <div key={i} className="robo-barra" title={`A${i}: ${v}`}>
                      <i style={{ blockSize: `${(v / 1023) * 100}%` }} data-preto={v > 500} />
                      <code>A{i}</code>
                    </div>
                  ))}
                </div>
                <dl className="robo-leituras">
                  <dt>Distância</dt><dd>{q.dist > 400 ? 'nada até 4 m' : `${q.dist.toFixed(0)} cm`}</dd>
                  <dt>Para-choque</dt><dd>{q.bateu ? 'apertado' : 'solto'}</dd>
                  <dt>Motores</dt><dd>{Math.round(q.me)} e {Math.round(q.md)}</dd>
                  <dt>Encoders</dt><dd>{q.ee} e {q.ed}</dd>
                </dl>
              </section>
            )}
          </div>
        </>
      )}
      {serial && <MonitorSerial texto={serial} aoLimpar={() => setSerial('')} />}
    </div>
  );
}
