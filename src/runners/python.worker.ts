/// <reference lib="webworker" />
// Runner de Python: Pyodide (CPython em WebAssembly) carregado sob demanda do jsDelivr.
// O service worker guarda os arquivos (URL com versão fixa => cache primeiro).
import { OutputBuffer, post, serve } from './worker-utils';
import { PYTHON_HARNESS } from './python-harness.ts';
import type { Diagnostic, RunStatus } from './types';

export const PYODIDE_VERSION = '314.0.8';
const INDEX_URL = `https://cdn.jsdelivr.net/npm/pyodide@${PYODIDE_VERSION}/`;

interface PyodideApi {
  runPython(code: string, opts?: { globals?: unknown }): unknown;
  setStdout(opts: { write: (buf: Uint8Array) => number }): void;
  setStderr(opts: { write: (buf: Uint8Array) => number }): void;
  globals: { get(name: string): (...args: unknown[]) => unknown };
}


let py: PyodideApi;
let out: OutputBuffer | null = null;
let err: OutputBuffer | null = null;
const dec = new TextDecoder();

serve({
  async init() {
    post({ type: 'progress', progress: { message: 'Baixando o Python (Pyodide)…' } });
    const mod = (await import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`)) as {
      loadPyodide: (o: { indexURL: string }) => Promise<PyodideApi>;
    };
    py = await mod.loadPyodide({ indexURL: INDEX_URL });
    post({ type: 'progress', progress: { message: 'Preparando o interpretador…', fraction: 0.95 } });
    // stdout/stderr no nível do descritor de arquivo; a decodificação em stream evita quebrar UTF-8 no meio.
    py.setStdout({ write: (b) => { out?.write(dec.decode(b, { stream: true })); return b.length; } });
    py.setStderr({ write: (b) => { err?.write(dec.decode(b, { stream: true })); return b.length; } });
    py.runPython(PYTHON_HARNESS);
  },

  async run({ id, code, stdin }) {
    out = new OutputBuffer(id, 'stdout');
    err = new OutputBuffer(id, 'stderr');
    post({ type: 'running', id });
    const t0 = performance.now();
    const raw = py.globals.get('__treino_run')(code, stdin) as string;
    const timeMs = Math.round(performance.now() - t0);
    const r = JSON.parse(raw) as {
      status: RunStatus; line?: number; col?: number; endLine?: number; endCol?: number; message?: string;
    };
    const diagnostics: Diagnostic[] = r.line
      ? [{
          line: r.line, col: r.col ?? 1, severity: 'error', message: r.message ?? '',
          ...(r.endLine ? { endLine: r.endLine } : {}), ...(r.endCol ? { endCol: r.endCol } : {}),
        }]
      : [];
    post({
      type: 'result', id,
      result: {
        status: r.status, stdout: out.text, stderr: err.text, timeMs, diagnostics,
        truncated: out.truncated || err.truncated,
      },
    });
    out = err = null;
  },
});
