/// <reference lib="webworker" />
// Runner de C#: .NET WebAssembly + Roslyn (projeto em runners/csharp, gerado por `npm run build:csharp`).
// Os arquivos ficam em <base>/runtimes/csharp/<versão>/_framework; current.json diz qual é a versão atual.
import { OutputBuffer, post, serve } from './worker-utils';
import { compilar, executar, resultadoCompilacao, resultadoExecucao, type RunnerCSharp } from './csharp-nucleo';

let runner: RunnerCSharp;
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
    const exports = (await runtime.getAssemblyExports('CSharpRunner.dll')) as { Runner: RunnerCSharp };
    runner = exports.Runner;
    post({ type: 'progress', progress: { message: 'Aquecendo o compilador C#…', fraction: 1 } });
    runner.Warmup();
  },

  async run({ id, code, stdin }) {
    // O Runner guarda a última compilação: "Enviar" roda o mesmo código em vários casos e só compila uma vez.
    const c = compilar(runner, code);
    if (!c.ok) {
      post({ type: 'result', id, result: resultadoCompilacao(c) });
      return;
    }
    out = new OutputBuffer(id, 'stdout');
    err = new OutputBuffer(id, 'stderr');
    post({ type: 'running', id, compileMs: c.compileMs });
    const t0 = performance.now();
    let e = null;
    try {
      e = executar(runner, stdin);
    } catch {
      // Pilha estourada: o runtime .NET encerrou. A página descarta este worker (reiniciar).
    }
    const result = resultadoExecucao(c, e, out.text, err.text, Math.round(performance.now() - t0));
    result.truncated = out.truncated || err.truncated;
    post({ type: 'result', id, result, ...(e ? {} : { reiniciar: true }) });
    out = err = null;
  },
});
