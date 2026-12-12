// Correção "robo" (Fase 17): o sketch dirige o robô em cada arena e passa quando cumpre todos os objetivos dela
// (src/robotica/arena.ts). Não há comparação com a solução: o objetivo é o critério (o caminho pode ser outro).
import type { ResultadoCaso, ResultadoCorrecao } from '../conteudo/correcao.ts';
import type { RunResult } from '../runners/types.ts';
import { descreverObjetivo, lerArena } from './arena.ts';

type Texto = string | string[];
const txt = (t: Texto) => (Array.isArray(t) ? t.join('\n') : t);

export interface ArenaExercicio { nome?: string; arena: Texto; oculto?: boolean }
export interface ExRobo { arenas: ArenaExercicio[] }

/** Roda o sketch numa arena (o worker do clang no site, o clang do Node no validador). */
export type RodarRobo = (codigo: string, arena: string) => Promise<RunResult>;

export async function corrigirRobo(ex: ExRobo, codigo: string, rodar: RodarRobo, envio: boolean): Promise<ResultadoCorrecao> {
  const arenas = ex.arenas.map((a, indice) => ({ ...a, indice, texto: txt(a.arena) })).filter((a) => envio || !a.oculto);
  const casos: ResultadoCaso[] = [];
  let diagnostics: ResultadoCorrecao['diagnostics'] = [];
  for (const a of arenas) {
    const r = await rodar(codigo, a.texto);
    diagnostics = r.diagnostics?.length ? r.diagnostics : diagnostics;
    const arena = lerArena(a.texto);
    const base = { indice: a.indice, oculto: !!a.oculto, entrada: a.nome ?? `Arena ${a.indice + 1}`, timeMs: r.timeMs,
      esperado: arena.objetivos.map((o) => descreverObjetivo(o, arena)).join('\n') };
    if (r.status !== 'ok' || !r.robo) {
      casos.push({ ...base, veredito: r.status === 'ok' ? 'runtime_error' : r.status, obtido: r.stdout, stderr: r.stderr });
      if (r.status === 'compile_error' || r.status === 'timeout') break;
      continue;
    }
    const objs = r.robo.objetivos;
    const falha = objs.find((o) => !o.ok);
    casos.push({
      ...base, veredito: falha ? 'resposta_errada' : 'aceito',
      obtido: objs.map((o) => `${o.ok ? 'cumprido' : 'falhou'}: ${o.detalhe}`).join('\n'),
      stderr: falha ? `${descreverObjetivo(falha.objetivo, arena)}: ${falha.detalhe}` : '',
    });
  }
  const falha = casos.find((c) => c.veredito !== 'aceito');
  return {
    veredito: falha ? falha.veredito : casos.length ? 'aceito' : 'compile_error',
    casos, naoExecutados: arenas.length - casos.length,
    timeMs: Math.max(0, ...casos.map((c) => c.timeMs)), diagnostics,
  };
}
