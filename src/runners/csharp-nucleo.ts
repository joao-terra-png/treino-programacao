// Parte do runner de C# que não depende do navegador: usada pelo worker (csharp.worker.ts) e pelo
// validador do conteúdo no Node (scripts/validar-conteudo.mjs), que roda o MESMO runtime .NET.
import type { Diagnostic, RunResult, RunStatus } from './types.ts';

/** Métodos [JSExport] de runners/csharp/Runner.cs. */
export interface RunnerCSharp {
  Warmup(): number;
  Compile(code: string): string;
  Execute(stdin: string): string;
}

export interface CompilacaoCSharp {
  ok: boolean;
  compileMs: number;
  stderr: string;
  /** Linha 0 = erro sem posição no código do aluno (ex.: falta o Main). */
  diagnostics: (Diagnostic & { id?: string })[];
}

export interface ExecucaoCSharp {
  status: RunStatus;
  timeMs: number;
  /** Linha da exceção no código do aluno (0 = desconhecida). */
  line: number;
  message: string | null;
  /** Vários arquivos: o arquivo da linha. */
  arquivo?: string | null;
}

/**
 * Pilha estourada (recursão infinita) é fatal no .NET: o runtime WebAssembly encerra e a chamada a
 * Execute lança no JavaScript. Quem chama descarta o runtime e cria outro na próxima execução.
 */
export const PILHA_ESTOURADA =
  'Exceção não tratada: System.StackOverflowException: a pilha de chamadas estourou.\n' +
  '→ Provavelmente uma recursão sem caso base (ou que nunca chega nele).';

export function compilar(runner: RunnerCSharp, codigo: string): CompilacaoCSharp {
  return JSON.parse(runner.Compile(codigo)) as CompilacaoCSharp;
}

export function executar(runner: RunnerCSharp, stdin: string): ExecucaoCSharp {
  return JSON.parse(runner.Execute(stdin)) as ExecucaoCSharp;
}

const comPosicao = (d: Diagnostic) => d.line > 0;

/** Resultado de um programa que não compilou. */
export function resultadoCompilacao(c: CompilacaoCSharp): RunResult {
  return { status: 'compile_error', stdout: '', stderr: c.stderr, timeMs: 0, compileMs: c.compileMs, diagnostics: c.diagnostics.filter(comPosicao) };
}

/**
 * Resultado de uma execução. `e` = null quando o runtime morreu (pilha estourada).
 * Avisos da compilação continuam sublinhados; uma exceção com linha conhecida vira um erro nessa linha.
 */
export function resultadoExecucao(
  c: CompilacaoCSharp, e: ExecucaoCSharp | null, stdout: string, stderr: string, timeMs: number,
): RunResult {
  const diagnostics = c.diagnostics.filter(comPosicao);
  if (!e) {
    const err = stderr && !stderr.endsWith('\n') ? `${stderr}\n` : stderr;
    return { status: 'runtime_error', stdout, stderr: err + PILHA_ESTOURADA, timeMs, compileMs: c.compileMs, diagnostics };
  }
  if (e.status === 'runtime_error' && e.line > 0) {
    diagnostics.push({ line: e.line, col: 1, severity: 'error', message: e.message ?? 'Exceção', ...(e.arquivo ? { arquivo: e.arquivo } : {}) });
  }
  return { status: e.status, stdout, stderr, timeMs: e.timeMs, compileMs: c.compileMs, diagnostics };
}
