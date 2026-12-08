/// <reference lib="webworker" />
// Runner de C#: .NET WebAssembly + Roslyn (projeto em runners/csharp, gerado por `npm run build:csharp`).
// Os arquivos ficam em <base>/runtimes/csharp/<versão>/_framework; current.json diz qual é a versão atual.
import { OutputBuffer, post, serve } from './worker-utils';
import type { Diagnostic, RunStatus } from './types';

interface RunnerExports {
  Runner: {
    Warmup(): number;
    Compile(code: string): string;
    Execute(stdin: string): string;
  };
}

let runner: RunnerExports['Runner'];
let out: OutputBuffer | null = null;
let err: OutputBuffer | null = null;

serve({
  async init() {
    const base = new URL(import.meta.env.BASE_URL, self.location.origin).href;
    const cur = await fetch(`${base}runtimes/csharp/current.json`, { cache: 'no-cache' });
    if (!cur.ok) throw new Error('Runtime de C# não encontrado (rode "npm run build:csharp").');
    const { version } = (await cur.json()) as { version: string };
    post({ type: 'progress', progress: { message: 'Baixando o .NET e o compilador C# (Roslyn)…', fraction: 0 } });

    const { dotnet } = await import(/* @vite-ignore */ `${base}runtimes/csharp/${version}/_framework/dotnet.js`);
    const runtime = await dotnet
      .withModuleConfig({
        onDownloadResourceProgress: (loaded: number, total: number) =>
          post({ type: 'progress', progress: { message: `Baixando o .NET e o compilador C# (${loaded}/${total} arquivos)…`, fraction: total ? loaded / total : 0 } }),
      })
      .create();
    // Saída do programa: o C# chama output() em blocos (ver JsWriter em Runner.cs).
    runtime.setModuleImports('runner', {
      output: (isErr: boolean, text: string) => (isErr ? err : out)?.write(text),
    });
    const exports = (await runtime.getAssemblyExports('CSharpRunner.dll')) as RunnerExports;
    runner = exports.Runner;
    post({ type: 'progress', progress: { message: 'Aquecendo o compilador C#…', fraction: 1 } });
    runner.Warmup();
  },

  async run({ id, code, stdin }) {
    const c = JSON.parse(runner.Compile(code)) as { ok: boolean; compileMs: number; stderr: string; diagnostics: Diagnostic[] };
    if (!c.ok) {
      post({ type: 'result', id, result: { status: 'compile_error', stdout: '', stderr: c.stderr, timeMs: 0, compileMs: c.compileMs, diagnostics: c.diagnostics } });
      return;
    }
    out = new OutputBuffer(id, 'stdout');
    err = new OutputBuffer(id, 'stderr');
    post({ type: 'running', id, compileMs: c.compileMs });
    const r = JSON.parse(runner.Execute(stdin)) as { status: RunStatus; timeMs: number };
    post({
      type: 'result', id,
      result: {
        status: r.status, timeMs: r.timeMs, stdout: out.text, stderr: err.text,
        compileMs: c.compileMs, diagnostics: c.diagnostics, truncated: out.truncated || err.truncated,
      },
    });
    out = err = null;
  },
});
