/// <reference lib="webworker" />
// Runner de C e C++: clang/LLD (YoWASP) compilando para wasm32-wasi dentro do navegador.
// O programa gerado roda neste mesmo worker sobre uma camada WASI mínima (browser_wasi_shim).
import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from '@bjorn3/browser_wasi_shim';
import { explainWasmTrap, parseClangDiagnostics, trapFunction } from './diagnostics';
import { OutputBuffer, post, serve } from './worker-utils';
import type { RunResult } from './types';

export const CLANG_VERSION = '22.0.0-git20695-13';
const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;

type Tree = { [name: string]: Tree | string | Uint8Array };
type RunClang = (
  args: string[],
  files: Tree,
  opts: {
    stdout?: ((b: Uint8Array | null) => void) | null;
    stderr?: ((b: Uint8Array | null) => void) | null;
    fetchProgress?: (e: { totalLength: number; doneLength: number }) => void;
  },
) => Promise<Tree>;

// Flags comuns. Decisões:
//  -fsanitize=undefined + trap: detecta ponteiro nulo, índice fora de vetor, overflow e divisão por zero
//    sem precisar do runtime do UBSan (o programa para com "unreachable", que explicamos em português).
//  --stack-first + pilha de 8 MB: recursão infinita estoura para fora da memória (trap) em vez de
//    corromper dados globais silenciosamente.
//  -fno-exceptions (C++): o libc++ do YoWASP não tem suporte a exceções.
const COMMON = [
  '-O1', '-Wall', '-fno-color-diagnostics',
  '-fsanitize=undefined', '-fsanitize-trap=undefined',
  '-Wl,-z,stack-size=8388608', '-Wl,--stack-first',
];
const C_FLAGS = ['clang', '-std=c17', ...COMMON];
const CPP_FLAGS = ['clang++', '-std=c++20', '-fno-exceptions', ...COMMON];

let runClang: RunClang;
const dec = new TextDecoder();
const enc = new TextEncoder();

async function compile(lang: 'c' | 'cpp', code: string) {
  const file = lang === 'c' ? 'main.c' : 'main.cpp';
  let stderr = '';
  const t0 = performance.now();
  try {
    const out = await runClang(
      [...(lang === 'c' ? C_FLAGS : CPP_FLAGS), file, '-o', 'main.wasm', '-lm'],
      { [file]: code },
      { stderr: (b) => { if (b) stderr += dec.decode(b, { stream: true }); } },
    );
    return { wasm: out['main.wasm'] as Uint8Array, stderr, file, compileMs: Math.round(performance.now() - t0) };
  } catch (e) {
    // YoWASP lança Exit quando o clang termina com código != 0 (erro de compilação).
    if (e && typeof e === 'object' && 'code' in e) return { wasm: null, stderr, file, compileMs: Math.round(performance.now() - t0) };
    throw e;
  }
}

serve({
  async init() {
    post({ type: 'progress', progress: { message: 'Baixando o compilador C/C++ (clang)…', fraction: 0 } });
    const mod = (await import(/* @vite-ignore */ CLANG_URL)) as { runClang: RunClang };
    runClang = mod.runClang;
    // Compila um programa mínimo: força o download do clang e dos cabeçalhos (com progresso)
    // e "aquece" o compilador, para a primeira execução de verdade ser rápida.
    let stderr = '';
    try {
      await runClang(['clang', '-c', 'x.c', '-o', 'x.o'], { 'x.c': 'int x;' }, {
        stderr: (b) => { if (b) stderr += dec.decode(b); },
        fetchProgress: ({ totalLength, doneLength }) =>
          post({ type: 'progress', progress: { message: 'Baixando o compilador C/C++ (clang)…', fraction: totalLength ? doneLength / totalLength : 0 } }),
      });
    } catch (e) {
      throw new Error(`Falha ao iniciar o clang: ${stderr || String(e)}`);
    }
  },

  async run({ id, lang, code, stdin }) {
    if (lang !== 'c' && lang !== 'cpp') throw new Error(`linguagem ${lang} não é deste runner`);
    const c = await compile(lang, code);
    const diagnostics = parseClangDiagnostics(c.stderr, c.file);
    if (!c.wasm) {
      post({ type: 'result', id, result: { status: 'compile_error', stdout: '', stderr: c.stderr, timeMs: 0, compileMs: c.compileMs, diagnostics } });
      return;
    }

    const module = await WebAssembly.compile(c.wasm as BufferSource);
    const out = new OutputBuffer(id, 'stdout');
    const err = new OutputBuffer(id, 'stderr');
    const fds = [
      new OpenFile(new File(enc.encode(stdin))),
      new ConsoleStdout((b) => out.write(dec.decode(b, { stream: true }))),
      new ConsoleStdout((b) => err.write(dec.decode(b, { stream: true }))),
      new PreopenDirectory('/', new Map()), // arquivos criados pelo programa ficam só na memória
    ];
    const wasi = new WASI(['main'], [], fds, { debug: false });
    const inst = (await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport })) as unknown as Parameters<WASI['start']>[0];

    post({ type: 'running', id, compileMs: c.compileMs });
    const t0 = performance.now();
    let result: RunResult;
    try {
      const exitCode = wasi.start(inst);
      const timeMs = Math.round(performance.now() - t0);
      if (exitCode === 0) {
        result = { status: 'ok', stdout: out.text, stderr: err.text, timeMs };
      } else {
        result = { status: 'runtime_error', stdout: out.text, stderr: err.text + `\nO programa terminou com código ${exitCode}.`, timeMs };
      }
    } catch (e) {
      const timeMs = Math.round(performance.now() - t0);
      const msg = e instanceof Error ? e.message : String(e);
      const fn = trapFunction(e instanceof Error ? e.stack : undefined);
      result = {
        status: 'runtime_error', stdout: out.text, timeMs,
        stderr: err.text + explainWasmTrap(msg) + (fn ? ` (na função ${fn})` : ''),
      };
    }
    result.compileMs = c.compileMs;
    result.diagnostics = diagnostics;
    result.truncated = out.truncated || err.truncated;
    post({ type: 'result', id, result });
  },
});
