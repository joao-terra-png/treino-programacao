/// <reference lib="webworker" />
// Runner de Python: Pyodide (CPython em WebAssembly) carregado sob demanda do jsDelivr.
// O service worker guarda os arquivos (URL com versão fixa => cache primeiro).
import { OutputBuffer, post, serve } from './worker-utils';
import type { Diagnostic, RunStatus } from './types';

export const PYODIDE_VERSION = '314.0.8';
const INDEX_URL = `https://cdn.jsdelivr.net/npm/pyodide@${PYODIDE_VERSION}/`;

interface PyodideApi {
  runPython(code: string, opts?: { globals?: unknown }): unknown;
  setStdout(opts: { write: (buf: Uint8Array) => number }): void;
  setStderr(opts: { write: (buf: Uint8Array) => number }): void;
  globals: { get(name: string): (...args: unknown[]) => unknown };
}

// Executa o código do aluno como "main.py", com stdin vindo de uma string, e devolve JSON
// com o status e a linha do erro. Só os quadros de main.py aparecem no traceback.
const HARNESS = String.raw`
import sys, io, json, traceback, linecache

def __treino_run(src, stdin_text):
    sys.stdin = io.StringIO(stdin_text)
    # Registra o código para o traceback mostrar as linhas de main.py.
    linecache.cache["main.py"] = (len(src), None, src.splitlines(True), "main.py")
    result = {"status": "ok"}
    try:
        code = compile(src, "main.py", "exec")
    except SyntaxError as e:
        sys.stderr.write("".join(traceback.format_exception_only(type(e), e)))
        result = {"status": "compile_error", "line": e.lineno, "col": e.offset,
                  "endLine": getattr(e, "end_lineno", None), "endCol": getattr(e, "end_offset", None),
                  "message": f"{type(e).__name__}: {e.msg}"}
        return json.dumps(result)
    g = {"__name__": "__main__", "__builtins__": __builtins__}
    try:
        exec(code, g)
    except SystemExit as e:
        if e.code not in (None, 0):
            sys.stderr.write(f"O programa terminou com código {e.code}\n")
            result = {"status": "runtime_error"}
    except BaseException as e:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "main.py"]
        text = "Traceback (most recent call last):\n" + "".join(traceback.format_list(frames))
        text += "".join(traceback.format_exception_only(type(e), e))
        sys.stderr.write(text)
        result = {"status": "runtime_error", "message": f"{type(e).__name__}: {e}"}
        if frames:
            result["line"] = frames[-1].lineno
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
    return json.dumps(result)
`;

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
    py.runPython(HARNESS);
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
