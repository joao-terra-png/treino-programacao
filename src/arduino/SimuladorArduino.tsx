// O simulador montado: botões (rodar, pausar, parar, velocidade), a placa com os componentes e o monitor serial.
// Usado na página #/arduino, na tela dos exercícios e nos blocos :::arduino da teoria. O editor fica com quem usa.
import { useEffect, useRef, useState } from 'react';
import { useConfig } from '../config';
import { SaidaExecucao } from '../components/SaidaExecucao';
import { Carregando } from '../components/useExecucao';
import type { RunResult } from '../runners/types';
import { PlacaArduino, entradasParaPlaca } from './PlacaArduino';
import { MonitorSerial } from './MonitorSerial';
import { TEM_JSPI, useArduino, type Arduino } from './useArduino';
import type { Componente } from './componentes';
import '../styles/arduino.css';

export interface PropsSimulador {
  codigo: () => string;
  componentes: Componente[];
  /** Roteiro de entradas: só usado na reprodução (sem o modo ao vivo). */
  roteiro?: string;
  /** Avisado com o resultado (erros de compilação vão para o editor). */
  aoResultado?: (r: RunResult | null) => void;
  /** Muda quando o pai quer rodar (botão "Rodar" fora do simulador, Ctrl+Enter). */
  pedidoRodar?: number;
}

const ESCALAS = [0.25, 0.5, 1, 2, 5];

export function SimuladorArduino({ codigo, componentes, roteiro = '', aoResultado, pedidoRodar }: PropsSimulador) {
  const a = useArduino();
  const [entradas, setEntradas] = useState<Record<string, number | string>>({});
  const config = useConfig();
  useBuzzer(a.fase === 'ao-vivo' && !a.pausado ? a.estado.tons : {}, config.sons ? config.volume : 0);

  const rodar = () => void a.rodar(codigo(), roteiro, entradasParaPlaca(valoresIniciais(componentes, entradas)));
  const ultimoPedido = useRef(pedidoRodar);
  useEffect(() => {
    if (pedidoRodar !== undefined && pedidoRodar !== ultimoPedido.current) { ultimoPedido.current = pedidoRodar; rodar(); }
  });
  useEffect(() => { aoResultado?.(a.resultado); }, [a.resultado, aoResultado]);

  const aoVivo = a.fase === 'ao-vivo';
  const mudarEntrada = (alvo: string, v: number) => {
    setEntradas((e) => ({ ...e, [alvo]: v }));
    if (aoVivo) for (const [k, x] of Object.entries(entradasParaPlaca({ [alvo]: v }))) a.entrar(k, x);
  };

  return (
    <div className="ard-simulador">
      <Controles a={a} aoRodar={rodar} />
      {!TEM_JSPI && (
        <p className="muted ard-aviso">
          Este navegador não tem o modo ao vivo (JSPI, do Chrome e do Edge): o programa roda 10 s simulados e a tela reproduz.
          Botões não respondem; potenciômetros e sensores valem desde o começo.
        </p>
      )}
      {a.carregando && <Carregando progresso={a.carregando} />}
      {a.mensagem && <p className="muted ard-aviso" role="status">{a.mensagem}</p>}
      {a.resultado && a.resultado.status !== 'ok' && <SaidaExecucao r={a.resultado} />}
      <PlacaArduino componentes={componentes} estado={a.estado} entradas={entradas} aoMudarEntrada={mudarEntrada}
        aoBotao={(p, ap) => a.botao(p, ap)} ativo={aoVivo} />
      <MonitorSerial texto={a.serial} aoLimpar={a.limparSerial} {...(aoVivo ? { aoEnviar: a.enviarSerial } : {})} />
    </div>
  );
}

function Controles({ a, aoRodar }: { a: Arduino; aoRodar: () => void }) {
  const rodando = a.fase === 'ao-vivo' || a.fase === 'reproduzindo';
  return (
    <div className="linha ard-controles">
      <button className="botao primario" onClick={aoRodar} disabled={a.fase === 'compilando'}>
        {a.fase === 'compilando' ? 'Compilando…' : rodando ? '↻ Recomeçar' : '▶ Rodar'}
      </button>
      <button className="botao" onClick={() => a.pausar(!a.pausado)} disabled={!rodando} aria-pressed={a.pausado}>{a.pausado ? '▶ Continuar' : '⏸ Pausar'}</button>
      <button className="botao" onClick={a.parar} disabled={!rodando}>■ Parar</button>
      <label className="muted">
        Velocidade{' '}
        <select value={a.escala} onChange={(e) => a.mudarEscala(Number(e.target.value))}>
          {ESCALAS.map((e) => <option key={e} value={e}>{String(e).replace('.', ',')}×</option>)}
        </select>
      </label>
      <span className="espaco" />
      <span className="muted ard-fase" role="status">{TEXTO_FASE[a.fase]}{a.pausado ? ' (pausado)' : ''}</span>
    </div>
  );
}

const TEXTO_FASE = { parado: '', compilando: 'compilando', 'ao-vivo': 'rodando ao vivo', reproduzindo: 'reproduzindo', terminou: 'parado' } as const;

/** Sensores começam no meio da faixa; o que o aluno mexeu fica. */
function valoresIniciais(componentes: Componente[], entradas: Record<string, number | string>) {
  const r: Record<string, number | string> = {};
  for (const c of componentes) {
    const p = c.pinos[0]!;
    const nome = p >= 14 ? `A${p - 14}` : `D${p}`;
    if (c.tipo === 'pot') r[nome] = 512;
    if (c.tipo === 'ldr') r[`luz:${nome}`] = 50;
    if (c.tipo === 'temperatura') r[`temperatura:${nome}`] = 25;
    if (c.tipo === 'ultrassom') r.distancia = 100;
  }
  return { ...r, ...entradas };
}

/** O som do buzzer (onda quadrada, como o tone() de verdade), só com os sons do site ligados. */
function useBuzzer(tons: Record<number, number>, volume: number) {
  const mesa = useRef<{ ctx: AudioContext; osc: Map<string, OscillatorNode>; ganho: GainNode } | null>(null);
  const chave = Object.entries(tons).filter(([, f]) => f > 0).map(([p, f]) => `${p}:${f}`).join(',');
  useEffect(() => {
    if (volume <= 0 || typeof AudioContext === 'undefined') return;
    if (!chave && !mesa.current) return;
    const m = (mesa.current ??= (() => { const ctx = new AudioContext(); const ganho = ctx.createGain(); ganho.connect(ctx.destination); return { ctx, osc: new Map(), ganho }; })());
    m.ganho.gain.value = 0.05 * volume;
    const ativos = new Set(chave ? chave.split(',') : []);
    for (const [k, o] of m.osc) if (!ativos.has(k)) { o.stop(); m.osc.delete(k); }
    for (const k of ativos) {
      if (m.osc.has(k)) continue;
      const o = m.ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = Number(k.split(':')[1]);
      o.connect(m.ganho);
      o.start();
      m.osc.set(k, o);
    }
  }, [chave, volume]);
  useEffect(() => () => { void mesa.current?.ctx.close(); }, []);
}
