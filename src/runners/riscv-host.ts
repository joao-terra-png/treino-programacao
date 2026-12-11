// "Runner" de RISC-V: o simulador próprio (src/riscv), na própria página e carregado só quando usado. Não precisa
// de worker: o limite de instruções faz o papel do timeout (laço infinito para em ≈ 0,1 s).
import type { Host } from './host';
import type { Lang, LoadInfo, LoadProgress, RunResult } from './types';

export class RiscvHost implements Host {
  loaded = false;
  async load(): Promise<LoadInfo> {
    const t0 = performance.now();
    await import('../riscv/index');
    this.loaded = true;
    return { loadMs: Math.round(performance.now() - t0), decodedBytes: 0 };
  }
  onProgress(_fn: (p: LoadProgress) => void): () => void { return () => {}; }
  async run(_lang: Lang, code: string, stdin: string): Promise<RunResult> {
    const [{ riscv }, { executarRiscv }] = await Promise.all([import('../riscv/index'), import('../riscv/nucleo')]);
    this.loaded = true;
    return executarRiscv(riscv, code, stdin).r;
  }
}

/**
 * Verilog não roda por aqui: os exercícios e os blocos da teoria usam a placa do simulador DE0-CV (src/de0), que
 * sintetiza com o Yosys e simula ciclo a ciclo. Este host só existe para a interface comum (run) responder algo útil.
 */
export class VerilogHost implements Host {
  loaded = true;
  async load(): Promise<LoadInfo> { return { loadMs: 0, decodedBytes: 0 }; }
  onProgress(_fn: (p: LoadProgress) => void): () => void { return () => {}; }
  async run(): Promise<RunResult> {
    return { status: 'compile_error', stdout: '', stderr: 'Verilog roda na placa do simulador DE0-CV: use "Rodar na placa".', timeMs: 0 };
  }
}

/**
 * "Runner" de lógica digital: cada linha "F = expressão" vira uma coluna da tabela-verdade (as variáveis são as
 * entradas). Serve aos blocos ```digital da teoria (comparar duas expressões, por exemplo).
 */
/** Circuitos elétricos: imprime o regime permanente (tensões dos rótulos e de cada peça). */
export class CircuitoHost implements Host {
  loaded = true;
  async load(): Promise<LoadInfo> { return { loadMs: 0, decodedBytes: 0 }; }
  onProgress(_fn: (p: LoadProgress) => void): () => void { return () => {}; }
  async run(_lang: Lang, code: string): Promise<RunResult> {
    const { relatorio } = await import('../eletronica/medidas');
    try {
      return { status: 'ok', stdout: relatorio(code), stderr: '', timeMs: 0 };
    } catch (e) {
      return { status: 'compile_error', stdout: '', stderr: e instanceof Error ? e.message : String(e), timeMs: 0 };
    }
  }
}

export class DigitalHost implements Host {
  loaded = true;
  async load(): Promise<LoadInfo> { return { loadMs: 0, decodedBytes: 0 }; }
  onProgress(_fn: (p: LoadProgress) => void): () => void { return () => {}; }
  async run(_lang: Lang, code: string): Promise<RunResult> {
    const { tabelaDeExpressoes } = await import('../digital/booleana');
    try {
      return { status: 'ok', stdout: tabelaDeExpressoes(code), stderr: '', timeMs: 0 };
    } catch (e) {
      return { status: 'compile_error', stdout: '', stderr: e instanceof Error ? e.message : String(e), timeMs: 0 };
    }
  }
}
