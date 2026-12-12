import type { Evento } from '../arduino/placa.ts';
import type { Rastro } from '../robotica/mundo.ts';
// Interface comum dos runners (ver docs/ESPECIFICACAO.md, "Execução de código").

export type Lang = 'python' | 'c' | 'cpp' | 'csharp' | 'pseudocodigo' | 'javascript' | 'html' | 'git' | 'sql' | 'riscv' | 'digital' | 'verilog' | 'circuito' | 'arduino';

/** Módulos prontos que o código JavaScript pode importar ("./util.js" → código). */
export type Modulos = Record<string, string>;

export type RunStatus = 'ok' | 'compile_error' | 'runtime_error' | 'timeout';

/** Erro/aviso com posição no código do aluno (linhas e colunas começam em 1). */
export interface Diagnostic {
  line: number;
  col: number;
  endLine?: number;
  endCol?: number;
  severity: 'error' | 'warning';
  message: string;
  /** Exercícios com vários arquivos (src/conteudo/arquivos.ts): o arquivo do erro. Sem ele, o primeiro editável. */
  arquivo?: string;
}

export interface RunResult {
  status: RunStatus;
  stdout: string;
  stderr: string;
  /** Tempo de execução do programa (sem contar compilação nem carregamento do runtime). */
  timeMs: number;
  /** Tempo de compilação, quando a linguagem compila. */
  compileMs?: number;
  diagnostics?: Diagnostic[];
  /** A saída passou do limite e foi cortada. */
  truncated?: boolean;
  /** SQL: o resultado de cada SELECT, na ordem (a correção compara o último). */
  tabelas?: { colunas: string[]; linhas: (number | string | null | Uint8Array)[][] }[];
  /** Arduino: o que aconteceu na placa (pinos, servos, LCD, serial) no tempo simulado. */
  arduino?: RegistroArduino;
  /** Robô (Fase 17): o percurso na arena, as batidas e os objetivos, para o replay e a correção. */
  robo?: Rastro;
  /** Arduino: o programa compilado, para o modo ao vivo rodar sem compilar de novo. */
  wasm?: Uint8Array;
}

export interface RegistroArduino {
  eventos: Evento[];
  /** Até quando simulou (ms). */
  duracaoMs: number;
  /** Mais de 20 mil mudanças: o registro foi cortado. */
  cortado: boolean;
}

/** Progresso do carregamento sob demanda de um runtime (Pyodide, clang, .NET). */
export interface LoadProgress {
  message: string;
  /** 0..1, quando conhecido. */
  fraction?: number;
}

/** Informações medidas quando o runtime termina de carregar. */
export interface LoadInfo {
  loadMs: number;
  /**
   * Tamanho dos arquivos do runtime, já descomprimidos (Resource Timing). O tamanho comprimido
   * não dá para medir daqui: atrás do service worker o navegador só vê o corpo descomprimido.
   */
  decodedBytes: number;
}

// ---- Protocolo entre a página e os workers ----

export type ToWorker =
  | { type: 'init' }
  | { type: 'run'; id: number; lang: Lang; code: string; stdin: string; modulos?: Modulos };

export type FromWorker =
  | { type: 'progress'; progress: LoadProgress }
  | { type: 'ready'; info: LoadInfo }
  | { type: 'init_error'; message: string }
  /** A compilação terminou e o programa vai começar: a partir daqui conta o timeout. */
  | { type: 'running'; id: number; compileMs?: number }
  /** Pedaço de saída enviado durante a execução (para mostrar o que saiu antes de um timeout). */
  | { type: 'output'; id: number; stream: 'stdout' | 'stderr'; text: string }
  /** reiniciar: o runtime morreu (ex.: pilha estourada no .NET) e o worker precisa ser recriado. */
  | { type: 'result'; id: number; result: RunResult; reiniciar?: boolean };

/** Limite de saída guardada por execução (evita travar a página com print em laço infinito). */
export const OUTPUT_LIMIT = 1 << 20;
