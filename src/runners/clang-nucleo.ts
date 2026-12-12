// Parte do runner de C/C++ que não depende do navegador: usada pelo worker (clang.worker.ts) e pelo
// validador do conteúdo no Node (scripts/validar-conteudo.mjs), que roda o MESMO clang do YoWASP
// (pacote npm na mesma versão) com as mesmas flags.
import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from '@bjorn3/browser_wasi_shim';
import { explainWasmTrap, parseClangDiagnostics, trapFunction } from './diagnostics.ts';
import type { Diagnostic, RunResult } from './types.ts';
import { separarArquivos } from '../conteudo/arquivos.ts';

/** Versão do @yowasp/clang (a mesma do devDependency usado pelo validador: ver clang-nucleo.test.ts). */
export const CLANG_VERSION = '22.0.0-git20695-13';

type Arvore = { [nome: string]: Arvore | string | Uint8Array };
export type RunClang = (
  args: string[],
  files: Arvore,
  opts: {
    stdout?: ((b: Uint8Array | null) => void) | null;
    stderr?: ((b: Uint8Array | null) => void) | null;
    fetchProgress?: (e: { totalLength: number; doneLength: number }) => void;
  },
) => Promise<Arvore>;

// Flags comuns. Decisões:
//  -fsanitize=undefined + trap: detecta ponteiro nulo, índice fora de vetor, overflow e divisão por zero
//    sem precisar do runtime do UBSan (o programa para com "unreachable", que explicamos em português).
//  --stack-first + pilha de 8 MB: recursão infinita estoura para fora da memória (trap) em vez de
//    corromper dados globais silenciosamente.
//  -fno-exceptions (C++): o libc++ do YoWASP não tem suporte a exceções.
const COMUNS = [
  '-O1', '-Wall', '-fno-color-diagnostics',
  '-fsanitize=undefined', '-fsanitize-trap=undefined',
  '-Wl,-z,stack-size=8388608', '-Wl,--stack-first',
];
const FLAGS_C = ['clang', '-std=c17', ...COMUNS];
export const FLAGS_CPP = ['clang++', '-std=c++20', '-fno-exceptions', ...COMUNS];

export interface CompilacaoClang {
  /** null = erro de compilação. */
  modulo: WebAssembly.Module | null;
  stderr: string;
  compileMs: number;
  diagnostics: Diagnostic[];
}

const dec = new TextDecoder();
const enc = new TextEncoder();

export async function compilarClang(runClang: RunClang, lang: 'c' | 'cpp', code: string): Promise<CompilacaoClang> {
  const arquivo = lang === 'c' ? 'main.c' : 'main.cpp';
  // Vários arquivos (src/conteudo/arquivos.ts): todos vão para o diretório; só os .c/.cpp são compilados.
  const pacote = separarArquivos(code);
  const arquivos = pacote ? Object.fromEntries(pacote.map((a) => [a.nome, a.texto])) : { [arquivo]: code };
  const fontes = pacote ? pacote.map((a) => a.nome).filter((n) => /\.(c|cpp)$/.test(n)) : [arquivo];
  let stderr = '';
  const t0 = performance.now();
  let wasm: Uint8Array | null = null;
  try {
    const out = await runClang(
      [...(lang === 'c' ? FLAGS_C : FLAGS_CPP), ...fontes, '-o', 'main.wasm', '-lm'],
      arquivos,
      { stderr: (b) => { if (b) stderr += dec.decode(b, { stream: true }); } },
    );
    wasm = out['main.wasm'] as Uint8Array;
  } catch (e) {
    // O YoWASP lança Exit quando o clang termina com código != 0 (erro de compilação).
    if (!(e && typeof e === 'object' && 'code' in e)) throw e;
  }
  const modulo = wasm ? await WebAssembly.compile(wasm as BufferSource) : null;
  return { modulo, stderr: explicarLigacao(stderr), compileMs: Math.round(performance.now() - t0), diagnostics: parseClangDiagnostics(stderr, pacote ? pacote.map((a) => a.nome) : arquivo) };
}

/** Erros do ligador (comuns com vários arquivos) em português: o nome da função e o que costuma faltar. */
export function explicarLigacao(stderr: string): string {
  return stderr
    .replace(/^wasm-ld: error: \S+: undefined symbol: (\S+)$/gm,
      (_, nome: string) => `erro de ligação: "${nome}" foi declarada mas não definida em nenhum arquivo (faltou escrever a função, ou o nome está diferente?)`)
    .replace(/^wasm-ld: error: duplicate symbol: (\S+)$/gm,
      (_, nome: string) => `erro de ligação: "${nome}" foi definida em mais de um arquivo (o corpo de uma função vai no .c, e o .h só tem o protótipo)`);
}

export function resultadoCompilacaoClang(c: CompilacaoClang): RunResult {
  return { status: 'compile_error', stdout: '', stderr: c.stderr, timeMs: 0, compileMs: c.compileMs, diagnostics: c.diagnostics };
}

/**
 * Roda o programa compilado sobre uma camada WASI mínima (stdin, stdout, stderr e um diretório "/"
 * em memória para arquivos). `saida` recebe os pedaços conforme o programa escreve e devolve o texto
 * acumulado (o worker corta em 1 MB). `aoIniciar` é chamado logo antes de executar (o timeout começa ali).
 */
export async function executarWasm(
  modulo: WebAssembly.Module,
  stdin: string,
  saida: { out(s: string): void; err(s: string): void; texto(): { stdout: string; stderr: string } },
  aoIniciar?: () => void,
): Promise<RunResult> {
  const fds = [
    new OpenFile(new File(enc.encode(stdin))),
    new ConsoleStdout((b) => saida.out(dec.decode(b, { stream: true }))),
    new ConsoleStdout((b) => saida.err(dec.decode(b, { stream: true }))),
    new PreopenDirectory('/', new Map()),
  ];
  const wasi = new WASI(['main'], [], fds, { debug: false });
  const inst = (await WebAssembly.instantiate(modulo, { wasi_snapshot_preview1: wasi.wasiImport })) as unknown as Parameters<WASI['start']>[0];
  aoIniciar?.();
  const t0 = performance.now();
  try {
    const codigoSaida = wasi.start(inst);
    const timeMs = Math.round(performance.now() - t0);
    const { stdout, stderr } = saida.texto();
    if (codigoSaida === 0) return { status: 'ok', stdout, stderr, timeMs };
    return { status: 'runtime_error', stdout, stderr: `${stderr}\nO programa terminou com código ${codigoSaida}.`, timeMs };
  } catch (e) {
    const timeMs = Math.round(performance.now() - t0);
    const msg = e instanceof Error ? e.message : String(e);
    const fn = trapFunction(e instanceof Error ? e.stack : undefined);
    const { stdout, stderr } = saida.texto();
    return { status: 'runtime_error', stdout, timeMs, stderr: stderr + explainWasmTrap(msg) + (fn ? ` (na função ${fn})` : '') };
  }
}
