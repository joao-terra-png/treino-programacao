// Modo ao vivo (Fase 16): o sketch já compilado roda aqui, com o delay esperando de verdade. O `ceder` do Arduino.h é
// um import WebAssembly.Suspending (JSPI): o programa pausa sem travar o worker, e as entradas da tela chegam nas pausas.
// Num worker à parte porque um laço sem delay nunca cede a vez de verdade: a página o mata com terminate().
import { instanciar } from './executar';
import { FimDaSimulacao, Placa } from './placa';
import { instantaneoDaPlaca, type Instantaneo } from './estado';
import { explainWasmTrap, trapFunction } from '../runners/diagnostics';

export type PedidoAoVivo =
  | { tipo: 'iniciar'; wasm: Uint8Array; escala: number }
  | { tipo: 'entrar'; alvo: string; valor: number | string }
  | { tipo: 'botao'; pino: number; apertado: boolean }
  | { tipo: 'pausar'; pausado: boolean }
  | { tipo: 'escala'; escala: number };

export type RespostaAoVivo =
  | { tipo: 'estado'; estado: Instantaneo; serial: string }
  | { tipo: 'fim'; ok: boolean; mensagem: string };

const enviar = (m: RespostaAoVivo) => postMessage(m);
let placa: Placa | null = null;
let enviado = 0;

function mandarEstado() {
  if (!placa) return;
  const serial = placa.serial.slice(enviado);
  enviado = placa.serial.length;
  enviar({ tipo: 'estado', estado: instantaneoDaPlaca(placa), serial });
}

async function iniciar(wasm: Uint8Array, escala: number) {
  const p = new Placa({ aoVivo: true, escala });
  placa = p;
  const modulo = await WebAssembly.compile(wasm as BufferSource);
  const imp = p.imports();
  const { inst } = await instanciar(modulo, p, { ...imp, ceder: new WebAssembly.Suspending(() => p.ceder()) as unknown as WebAssembly.ImportValue });
  // ~30 quadros por segundo: o bastante para LEDs e servos, sem afogar a página em mensagens.
  const relogio = setInterval(mandarEstado, 33);
  try {
    await WebAssembly.promising(inst.exports._start as () => void)();
    enviar({ tipo: 'fim', ok: true, mensagem: 'O programa terminou (saiu do loop).' });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (e instanceof FimDaSimulacao || /proc_exit|exit with exit code/i.test(msg)) enviar({ tipo: 'fim', ok: true, mensagem: 'O programa terminou.' });
    else {
      const fn = trapFunction(e instanceof Error ? e.stack : undefined);
      enviar({ tipo: 'fim', ok: false, mensagem: `Em t = ${Math.round(p.ms)} ms: ${explainWasmTrap(msg)}${fn ? ` (na função ${fn})` : ''}` });
    }
  } finally {
    clearInterval(relogio);
    mandarEstado();
  }
}

addEventListener('message', (ev: MessageEvent<PedidoAoVivo>) => {
  const m = ev.data;
  if (m.tipo === 'iniciar') void iniciar(m.wasm, m.escala);
  else if (!placa) return;
  else if (m.tipo === 'entrar') placa.entrar(m.alvo, m.valor);
  else if (m.tipo === 'botao') placa.botao(m.pino, m.apertado);
  else if (m.tipo === 'pausar') placa.pausar(m.pausado);
  else if (m.tipo === 'escala') placa.reancorar(m.escala);
});
