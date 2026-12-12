import { WorkerHost, type Host } from './host';
import { IframeHost } from './iframe-host';
import { GitHost } from './git-host';
import { CircuitoHost, DigitalHost, RiscvHost, VerilogHost } from './riscv-host';
import type { Lang, Modulos, RunResult } from './types';

// Um worker por runtime. C e C++ compartilham o mesmo clang.
const hosts = {
  python: new WorkerHost(() => new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module', name: 'python' })),
  clang: new WorkerHost(() => new Worker(new URL('./clang.worker.ts', import.meta.url), { type: 'module', name: 'clang' })),
  csharp: new WorkerHost(() => new Worker(new URL('./csharp.worker.ts', import.meta.url), { type: 'module', name: 'csharp' })),
  // Pseudocódigo: interpretador próprio (src/pseudo), sem download; o worker só existe para o timeout.
  pseudocodigo: new WorkerHost(() => new Worker(new URL('./pseudo.worker.ts', import.meta.url), { type: 'module', name: 'pseudocodigo' })),
  // JavaScript de console: o próprio navegador; o worker também só existe para o timeout.
  javascript: new WorkerHost(() => new Worker(new URL('./js.worker.ts', import.meta.url), { type: 'module', name: 'javascript' })),
  // HTML: iframe isolado (o DOM não existe num worker).
  html: new IframeHost(),
  // Git: terminal simulado na própria página (src/git), carregado só quando usado.
  git: new GitHost(),
  // SQL: SQLite em WebAssembly (sql.js), baixado na primeira consulta.
  sql: new WorkerHost(() => new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module', name: 'sql' })),
  // RISC-V: simulador próprio (src/riscv) na página, com o montador do simulador DE0-CV.
  riscv: new RiscvHost(),
  // Lógica digital: tabela-verdade das expressões (src/digital).
  digital: new DigitalHost(),
  // Verilog: na placa do simulador DE0-CV (src/de0), não por run().
  verilog: new VerilogHost(),
  // Circuitos elétricos: a análise DC do simulador (src/eletronica), na própria página.
  circuito: new CircuitoHost(),
};

export type RuntimeId = keyof typeof hosts;

export function runtimeOf(lang: Lang): RuntimeId {
  return lang === 'c' || lang === 'cpp' || lang === 'arduino' ? 'clang' : lang;
}

export function hostFor(lang: Lang): Host {
  return hosts[runtimeOf(lang)];
}

/** run(lang, code, stdin, timeoutMs) -> { status, stdout, stderr, timeMs } */
export function run(lang: Lang, code: string, stdin: string, timeoutMs: number, modulos?: Modulos): Promise<RunResult> {
  return hostFor(lang).run(lang, code, stdin, timeoutMs, modulos);
}

export const LANG_LABEL: Record<Lang, string> = {
  python: 'Python',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  pseudocodigo: 'Pseudocódigo',
  javascript: 'JavaScript',
  html: 'HTML',
  git: 'Git (terminal)',
  sql: 'SQL',
  riscv: 'RISC-V',
  digital: 'Lógica digital',
  verilog: 'SystemVerilog',
  circuito: 'Circuito',
  arduino: 'Arduino',
};

export type { Lang, RunResult } from './types';

// Gancho de depuração/testes no navegador: await __treinoRun('python', 'print(1)', '', 5000)
(globalThis as unknown as { __treinoRun: typeof run }).__treinoRun = run;
