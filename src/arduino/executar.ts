// Compilar um sketch com o clang do site e rodá-lo no modo rápido (relógio simulado). Sem DOM: usado pelo
// worker do clang e pelo validador. Os cabeçalhos (src/arduino/c/) chegam como texto: ?raw no navegador,
// lidos do disco no validador.
import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from '@bjorn3/browser_wasi_shim';
import { explainWasmTrap, parseClangDiagnostics, trapFunction } from '../runners/diagnostics.ts';
import { explicarLigacao, FLAGS_CPP, type CompilacaoClang, type RunClang } from '../runners/clang-nucleo.ts';
import type { RunResult } from '../runners/types.ts';
import { FimDaSimulacao, Placa } from './placa.ts';
import { ErroRoteiro, lerRoteiro } from './roteiro.ts';
import { sketchParaCpp } from './sketch.ts';
import { ErroArena, lerArena } from '../robotica/arena.ts';
import { Mundo } from '../robotica/mundo.ts';
import { ligarRobo } from '../robotica/robo-placa.ts';

export interface FontesArduino { 'Arduino.h': string; 'Servo.h': string; 'LiquidCrystal.h': string; 'Robo.h': string; 'nucleo.cpp': string }

export const DURACAO_PADRAO_MS = 5000;

const dec = new TextDecoder();

export interface CompilacaoArduino extends CompilacaoClang { wasm: Uint8Array | null }

/** nucleo.o compilado uma vez por sessão (worker ou validador): cada sketch só compila o próprio arquivo. */
const nucleos = new WeakMap<RunClang, Promise<Uint8Array>>();

const FLAGS = [...FLAGS_CPP, '-I.', '-Wno-unused-variable'];

function compilarNucleo(runClang: RunClang, fontes: FontesArduino): Promise<Uint8Array> {
  let p = nucleos.get(runClang);
  if (!p) {
    p = runClang([...FLAGS, '-c', 'nucleo.cpp', '-o', 'nucleo.o'], { ...fontes }, {}).then((o) => o['nucleo.o'] as Uint8Array);
    p.catch(() => nucleos.delete(runClang));
    nucleos.set(runClang, p);
  }
  return p;
}

export async function compilarArduino(runClang: RunClang, codigo: string, fontes: FontesArduino): Promise<CompilacaoArduino> {
  let stderr = '';
  const t0 = performance.now();
  let wasm: Uint8Array | null = null;
  const nucleo = await compilarNucleo(runClang, fontes);
  try {
    const out = await runClang([...FLAGS, 'sketch.cpp', 'nucleo.o', '-o', 'sketch.wasm'],
      { ...fontes, 'nucleo.o': nucleo, 'sketch.cpp': sketchParaCpp(codigo) },
      { stderr: (b) => { if (b) stderr += dec.decode(b, { stream: true }); } });
    wasm = out['sketch.wasm'] as Uint8Array;
  } catch (e) {
    if (!(e && typeof e === 'object' && 'code' in e)) throw e;
  }
  const modulo = wasm ? await WebAssembly.compile(wasm as BufferSource) : null;
  // "undefined symbol: loop" (faltou a função) também cai na explicação do ligador.
  const texto = explicarLigacao(stderr.replace(/^\.\//gm, ''));
  return { modulo, wasm, stderr: texto, compileMs: Math.round(performance.now() - t0), diagnostics: parseClangDiagnostics(stderr, 'sketch.ino') };
}

/** A camada WASI mínima (o libc usa só para abortar) e os imports da placa. */
export function instanciar(modulo: WebAssembly.Module, placa: Placa, imports?: Record<string, WebAssembly.ImportValue>) {
  const wasi = new WASI([], [], [new OpenFile(new File([])), new ConsoleStdout(() => {}), new ConsoleStdout(() => {}), new PreopenDirectory('/', new Map())]);
  return WebAssembly.instantiate(modulo, { wasi_snapshot_preview1: wasi.wasiImport, arduino: imports ?? placa.imports() }).then((inst) => {
    (wasi as unknown as { inst: WebAssembly.Instance }).inst = inst;
    placa.ligar(inst);
    return { inst, wasi };
  });
}

/** Robô (Fase 17): quando a entrada é uma arena ("arena largura altura" na primeira linha), o sketch dirige o robô. */
export const ehArena = (entrada: string) => /^\s*(?:#[^\n]*\n\s*)*arena\s/.test(entrada);

async function executarRobo(modulo: WebAssembly.Module, texto: string): Promise<RunResult> {
  let arena;
  try { arena = lerArena(texto); } catch (e) {
    if (e instanceof ErroArena) return { status: 'runtime_error', stdout: '', stderr: `Arena: ${e.message}`, timeMs: 0 };
    throw e;
  }
  const placa = new Placa({ duracaoMs: arena.tempo * 1000 });
  const mundo = new Mundo(arena);
  ligarRobo(placa, mundo, () => { throw new FimDaSimulacao(); });
  const { inst } = await instanciar(modulo, placa);
  const t0 = performance.now();
  const fim = (status: RunResult['status'], stderr = ''): RunResult => ({ status, stdout: placa.serial, stderr, timeMs: Math.round(performance.now() - t0), robo: mundo.rastro() });
  try {
    (inst.exports._start as () => void)();
    return fim('ok');
  } catch (e) {
    if (e instanceof FimDaSimulacao) return fim('ok');
    const msg = e instanceof Error ? e.message : String(e);
    if (/proc_exit|exit with exit code/i.test(msg)) return fim('ok');
    const fn = trapFunction(e instanceof Error ? e.stack : undefined);
    return fim('runtime_error', `Em t = ${Math.round(placa.ms)} ms: ${explainWasmTrap(msg)}${fn ? ` (na função ${fn})` : ''}`);
  }
}

/** Modo rápido: roda até a duração do roteiro (padrão 5 s simulados). stdout = saída serial. */
export async function executarArduino(modulo: WebAssembly.Module, roteiroTexto: string): Promise<RunResult> {
  if (ehArena(roteiroTexto)) return executarRobo(modulo, roteiroTexto);
  let roteiro;
  try { roteiro = lerRoteiro(roteiroTexto); } catch (e) {
    if (e instanceof ErroRoteiro) return { status: 'runtime_error', stdout: '', stderr: `Roteiro de entradas: ${e.message}`, timeMs: 0 };
    throw e;
  }
  const duracaoMs = roteiro.duracaoMs ?? DURACAO_PADRAO_MS;
  const placa = new Placa({ duracaoMs, entradas: roteiro.entradas });
  const { inst } = await instanciar(modulo, placa);
  const t0 = performance.now();
  const fim = (status: RunResult['status'], stderr = ''): RunResult => ({
    status, stdout: placa.serial, stderr, timeMs: Math.round(performance.now() - t0),
    arduino: { eventos: placa.eventos, duracaoMs: Math.min(duracaoMs, placa.ms), cortado: placa.eventosCortados },
  });
  try {
    (inst.exports._start as () => void)();
    return fim('ok');
  } catch (e) {
    if (e instanceof FimDaSimulacao) return fim('ok');
    const msg = e instanceof Error ? e.message : String(e);
    if (/proc_exit|exit with exit code/i.test(msg)) return fim('ok');
    const fn = trapFunction(e instanceof Error ? e.stack : undefined);
    return fim('runtime_error', `Em t = ${Math.round(placa.ms)} ms: ${explainWasmTrap(msg)}${fn ? ` (na função ${fn})` : ''}`);
  }
}
