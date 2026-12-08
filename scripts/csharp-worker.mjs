// Runner de C# no Node (worker_thread) para o validador: carrega o MESMO runtime .NET WebAssembly que
// o site usa (public/runtimes/csharp/<versão>/_framework/dotnet.js roda no Node sem mudanças) e a mesma
// lógica do worker do navegador (src/runners/csharp-nucleo.ts). Fica num worker_thread para que o
// validador consiga encerrar um laço infinito (timeout) ou um runtime morto (pilha estourada).
import { parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { compilar, executar, resultadoCompilacao, resultadoExecucao } from '../src/runners/csharp-nucleo.ts';

const LIMITE = 1 << 20;
const { dotnet } = await import(pathToFileURL(workerData.dotnetJs).href);
const runtime = await dotnet.create();
let out = '';
let err = '';
runtime.setModuleImports('runner', {
  output: (isErr, texto) => {
    if (isErr) { if (err.length < LIMITE) err += texto; } else if (out.length < LIMITE) out += texto;
  },
});
const runner = (await runtime.getAssemblyExports('CSharpRunner.dll')).Runner;
runner.Warmup();

parentPort.on('message', ({ id, code, stdin }) => {
  const c = compilar(runner, code);
  if (!c.ok) { parentPort.postMessage({ id, result: resultadoCompilacao(c) }); return; }
  out = '';
  err = '';
  parentPort.postMessage({ id, running: true });
  const t0 = performance.now();
  let e = null;
  try { e = executar(runner, stdin); } catch { /* pilha estourada: o runtime morreu */ }
  parentPort.postMessage({ id, result: resultadoExecucao(c, e, out, err, Math.round(performance.now() - t0)), reiniciar: !e });
});
parentPort.postMessage({ pronto: true });
