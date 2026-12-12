// Rodar um sketch na tela: compila no worker do clang (que já roda o modo rápido) e então
//  - com JSPI (Chrome/Edge): roda ao vivo no aovivo.worker, com delay de verdade e as entradas da tela;
//  - sem JSPI: reproduz o registro do modo rápido (10 s simulados, entradas só pelo roteiro).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useExecucao } from '../components/useExecucao';
import type { LoadProgress, RunResult } from '../runners/types';
import { instantaneoNoTempo, instantaneoVazio, serialAte, type Instantaneo } from './estado';
import type { PedidoAoVivo, RespostaAoVivo } from './aovivo.worker';

export const TEM_JSPI = typeof WebAssembly !== 'undefined' && 'Suspending' in WebAssembly && 'promising' in WebAssembly;

export type FaseArduino = 'parado' | 'compilando' | 'ao-vivo' | 'reproduzindo' | 'terminou';

export interface Arduino {
  fase: FaseArduino;
  pausado: boolean;
  estado: Instantaneo;
  serial: string;
  /** Erro de compilação ou de execução (resultado do runner) e mensagens do modo ao vivo. */
  resultado: RunResult | null;
  mensagem: string;
  escala: number;
  /** Baixando o compilador (a primeira vez são uns 100 MB; depois vem do cache). */
  carregando: LoadProgress | null;
  rodar: (codigo: string, roteiro: string, entradas: Record<string, number | string>) => Promise<void>;
  parar: () => void;
  pausar: (p: boolean) => void;
  mudarEscala: (e: number) => void;
  entrar: (alvo: string, valor: number | string) => void;
  botao: (pino: number, apertado: boolean) => void;
  enviarSerial: (texto: string) => void;
  limparSerial: () => void;
}

const DURACAO_REPRODUCAO = 'duracao=10s';

export function useArduino(): Arduino {
  const [fase, setFase] = useState<FaseArduino>('parado');
  const [pausado, setPausado] = useState(false);
  const [estado, setEstado] = useState<Instantaneo>(instantaneoVazio);
  const [serial, setSerial] = useState('');
  const [resultado, setResultado] = useState<RunResult | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [escala, setEscala] = useState(1);
  const exec = useExecucao('arduino');
  const worker = useRef<Worker | null>(null);
  const quadro = useRef(0);
  const reproducao = useRef<{ r: RunResult; inicio: number; pausaEm: number | null } | null>(null);
  const escalaAtual = useRef(1);
  const textoSerial = useRef('');

  const parar = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
    cancelAnimationFrame(quadro.current);
    reproducao.current = null;
    setPausado(false);
    setFase((f) => (f === 'parado' ? f : 'terminou'));
  }, []);
  useEffect(() => parar, [parar]);

  const enviar = (m: PedidoAoVivo) => worker.current?.postMessage(m);

  const reproduzir = (r: RunResult) => {
    const dur = r.arduino?.duracaoMs ?? 0;
    reproducao.current = { r, inicio: performance.now(), pausaEm: null };
    const passo = () => {
      const rep = reproducao.current;
      if (!rep) return;
      const ms = rep.pausaEm ?? Math.min(dur, (performance.now() - rep.inicio) * escalaAtual.current);
      const ev = rep.r.arduino?.eventos ?? [];
      setEstado(instantaneoNoTempo(ev, ms));
      setSerial(serialAte(ev, ms));
      if (ms >= dur) { setFase('terminou'); setMensagem(`Fim da reprodução (${dur / 1000} s simulados).`); return; }
      quadro.current = requestAnimationFrame(passo);
    };
    setFase('reproduzindo');
    quadro.current = requestAnimationFrame(passo);
  };

  const rodar = useCallback(async (codigo: string, roteiro: string, entradas: Record<string, number | string>) => {
    parar();
    setFase('compilando');
    setResultado(null);
    setMensagem('');
    setSerial('');
    setEstado(instantaneoVazio());
    // Sem JSPI, as entradas da tela entram no começo do roteiro (valem do instante 0).
    const inicio = Object.entries(entradas).map(([a, v]) => `${a}=${typeof v === 'string' ? JSON.stringify(v) : v}`).join('\n');
    const r = await exec.executar(codigo, `${DURACAO_REPRODUCAO}\n${inicio}\n${TEM_JSPI ? '' : roteiro}`, 15000);
    if (!r) { setMensagem('Não foi possível baixar o compilador: confira a conexão e tente de novo.'); setFase('terminou'); return; }
    if (r.status !== 'ok' || !r.wasm) {
      setResultado(r);
      setFase('terminou');
      if (r.arduino) { setEstado(instantaneoNoTempo(r.arduino.eventos, r.arduino.duracaoMs)); setSerial(r.stdout); }
      return;
    }
    if (!TEM_JSPI) { reproduzir(r); return; }
    const w = new Worker(new URL('./aovivo.worker.ts', import.meta.url), { type: 'module', name: 'arduino-ao-vivo' });
    worker.current = w;
    textoSerial.current = '';
    w.addEventListener('message', (ev: MessageEvent<RespostaAoVivo>) => {
      const m = ev.data;
      if (m.tipo === 'estado') {
        setEstado(m.estado);
        if (m.serial) { textoSerial.current = (textoSerial.current + m.serial).slice(-200_000); setSerial(textoSerial.current); }
      } else {
        setMensagem(m.mensagem);
        if (!m.ok) setResultado({ status: 'runtime_error', stdout: '', stderr: m.mensagem, timeMs: 0 });
        setFase('terminou');
        worker.current = null;
        w.terminate();
      }
    });
    w.addEventListener('error', (e) => { setMensagem(`O simulador parou: ${e.message}`); setFase('terminou'); });
    w.postMessage({ tipo: 'iniciar', wasm: r.wasm, escala: escalaAtual.current } satisfies PedidoAoVivo);
    for (const [alvo, valor] of Object.entries(entradas)) w.postMessage({ tipo: 'entrar', alvo, valor } satisfies PedidoAoVivo);
    setFase('ao-vivo');
  }, [parar, exec]);

  const pausar = (p: boolean) => {
    setPausado(p);
    enviar({ tipo: 'pausar', pausado: p });
    const rep = reproducao.current;
    if (rep) {
      if (p) rep.pausaEm = (performance.now() - rep.inicio) * escalaAtual.current;
      else if (rep.pausaEm !== null) { rep.inicio = performance.now() - rep.pausaEm / escalaAtual.current; rep.pausaEm = null; }
    }
  };

  const mudarEscala = (e: number) => {
    const rep = reproducao.current;
    if (rep && rep.pausaEm === null) {
      const ms = (performance.now() - rep.inicio) * escalaAtual.current;
      rep.inicio = performance.now() - ms / e;
    }
    escalaAtual.current = e;
    setEscala(e);
    enviar({ tipo: 'escala', escala: e });
  };

  return {
    fase, pausado, estado, serial, resultado, mensagem, escala, carregando: exec.carregando, rodar, parar, pausar, mudarEscala,
    entrar: (alvo, valor) => enviar({ tipo: 'entrar', alvo, valor }),
    botao: (pino, apertado) => enviar({ tipo: 'botao', pino, apertado }),
    enviarSerial: (t) => enviar({ tipo: 'entrar', alvo: 'serial', valor: t }),
    limparSerial: () => { textoSerial.current = ''; setSerial(''); },
  };
}
