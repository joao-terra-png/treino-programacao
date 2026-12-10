// Correção de um exercício: roda o código em cada caso de teste e compara a saída.
// Recebe a função que executa (o runner do navegador ou o Pyodide do validador no Node).
import { compararSaida, type Diferenca } from './comparador.ts';
import type { CasoTeste } from './schema.ts';
import type { Diagnostic, Lang, RunResult } from '../runners/types.ts';

export type Veredito = 'aceito' | 'resposta_errada' | 'compile_error' | 'runtime_error' | 'timeout';

export const VEREDITO_TEXTO: Record<Veredito, string> = {
  aceito: 'Aceito',
  resposta_errada: 'Resposta errada',
  compile_error: 'Erro de sintaxe/compilação',
  runtime_error: 'Erro durante a execução',
  timeout: 'Tempo limite excedido',
};

export type Executar = (lang: Lang, code: string, stdin: string, timeoutMs: number, modulos?: Record<string, string>) => Promise<RunResult>;

export interface ResultadoCaso {
  /** Posição do caso na lista do exercício (começa em 0). */
  indice: number;
  oculto: boolean;
  veredito: Veredito;
  entrada: string;
  esperado: string;
  obtido: string;
  stderr: string;
  timeMs: number;
  diferenca?: Diferenca;
}

export interface ResultadoCorrecao {
  veredito: Veredito;
  casos: ResultadoCaso[];
  /** Casos que nem rodaram (a correção para no primeiro erro de compilação ou tempo esgotado). */
  naoExecutados: number;
  /** Maior tempo de execução entre os casos. */
  timeMs: number;
  diagnostics: Diagnostic[];
}

export function vereditoDoCaso(esperado: string, r: RunResult): { veredito: Veredito; diferenca?: Diferenca } {
  if (r.status !== 'ok') return { veredito: r.status };
  const c = compararSaida(esperado, r.stdout);
  return c.iguais ? { veredito: 'aceito' } : { veredito: 'resposta_errada', diferenca: c.diferenca };
}

/**
 * Roda os casos em ordem. Para no primeiro erro de compilação (todos falhariam igual) ou de
 * tempo esgotado (cada um custaria o tempo limite inteiro); nos outros erros continua, para
 * mostrar quantos casos passam.
 */
export async function corrigir(
  casos: CasoTeste[],
  codigo: string,
  lang: Lang,
  executar: Executar,
  tempoLimiteMs: number,
  /** JavaScript: módulos prontos que o código pode importar. */
  modulos?: Record<string, string>,
): Promise<ResultadoCorrecao> {
  const resultados: ResultadoCaso[] = [];
  let diagnostics: Diagnostic[] = [];
  for (let i = 0; i < casos.length; i++) {
    const caso = casos[i]!;
    const r = await executar(lang, codigo, caso.entrada, tempoLimiteMs, ...(modulos ? [modulos] : []));
    const { veredito, diferenca } = vereditoDoCaso(caso.saida, r);
    if (!diagnostics.length && r.diagnostics?.length) diagnostics = r.diagnostics;
    resultados.push({
      indice: i, oculto: caso.oculto, veredito, entrada: caso.entrada, esperado: caso.saida,
      obtido: r.stdout, stderr: r.stderr, timeMs: r.timeMs, ...(diferenca ? { diferenca } : {}),
    });
    if (veredito === 'compile_error' || veredito === 'timeout') break;
  }
  const falha = resultados.find((r) => r.veredito !== 'aceito');
  return {
    veredito: falha ? falha.veredito : 'aceito',
    casos: resultados,
    naoExecutados: casos.length - resultados.length,
    timeMs: Math.max(0, ...resultados.map((r) => r.timeMs)),
    diagnostics,
  };
}
