// Execução do pseudocódigo com a interface comum dos runners (usada pelo worker e pelo validador).
import { analisar, ErroPseudo } from './sintaxe.ts';
import { ErroLimite, eventos } from './execucao.ts';
import type { RunResult } from '../runners/types.ts';

export interface OpcoesRun {
  /** Sem worker (validador no Node) o laço infinito é pego pela contagem de passos. */
  limitePassos?: number;
  aoEscrever?: (texto: string) => void;
}

export function executarPseudo(codigo: string, entrada: string, o: OpcoesRun = {}): RunResult {
  const t0 = performance.now();
  let saida = '';
  try {
    const prog = analisar(codigo);
    const { gerador, saida: ler } = eventos(prog, {
      entrada,
      ...(o.limitePassos ? { limitePassos: o.limitePassos } : {}),
      ...(o.aoEscrever ? { aoEscrever: o.aoEscrever } : {}),
    });
    try {
      for (const _ of gerador) { /* só executa */ }
    } finally {
      saida = ler();
    }
    return { status: 'ok', stdout: saida, stderr: '', timeMs: Math.round(performance.now() - t0) };
  } catch (e) {
    const timeMs = Math.round(performance.now() - t0);
    if (e instanceof RangeError) {
      // Pilha do JavaScript estourou antes do limite de chamadas do interpretador.
      return { status: 'runtime_error', stdout: saida, stderr: 'Erro: chamadas demais uma dentro da outra (recursão sem fim?): a pilha estourou.', timeMs };
    }
    if (e instanceof ErroLimite) {
      return { status: 'timeout', stdout: saida, stderr: 'O programa não terminou (laço infinito?).', timeMs };
    }
    if (e instanceof ErroPseudo) {
      const sintaxe = e.tipo === 'sintaxe';
      return {
        status: sintaxe ? 'compile_error' : 'runtime_error',
        stdout: saida,
        stderr: `${sintaxe ? 'Erro de sintaxe' : 'Erro'} na linha ${e.linha}: ${e.message}`,
        timeMs,
        diagnostics: [{ line: e.linha, col: e.coluna, severity: 'error', message: e.message }],
      };
    }
    throw e;
  }
}
