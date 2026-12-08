// Regras do progresso de um exercício (funções puras, testadas em progresso.test.ts).
import type { Veredito } from '../conteudo/correcao.ts';
import type { Lang } from '../runners/types.ts';

/** Onde o exercício mora: trilha (ex.: "python") e tópico (ex.: "condicionais"). */
export interface Local {
  trilha: string;
  topico: string;
  exercicioId: string;
  /** Título do exercício (guardado junto para listar sem carregar o conteúdo). */
  titulo: string;
}

/** Uma submissão ("Enviar"), com tudo o que as estatísticas da Fase 3 vão precisar. */
export interface Submissao extends Local {
  id?: number;
  linguagem: Lang;
  veredito: Veredito;
  casosAprovados: number;
  casosTotal: number;
  /** Maior tempo de execução entre os casos. */
  timeMs: number;
  /** Tempo com o exercício aberto desde a submissão anterior (ou desde que abriu). */
  tempoGastoMs: number;
  /** Número desta tentativa no exercício (começa em 1). */
  tentativa: number;
  dicasVistas: number;
  viuSolucao: boolean;
  codigo: string;
  criadoEm: number;
}

export interface ProgressoExercicio extends Local {
  tentativas: number;
  resolvido: boolean;
  resolvidoEm?: number;
  /** Quantas submissões até o primeiro "aceito". */
  tentativasAteResolver?: number;
  dicasVistas: number;
  viuSolucao: boolean;
  /** Viu a solução antes de acertar (conta como "resolvido com ajuda"). */
  viuSolucaoAntes: boolean;
  ultimoVeredito?: Veredito;
  atualizadoEm: number;
}

export function progressoVazio(local: Local, agora: number): ProgressoExercicio {
  return { ...local, tentativas: 0, resolvido: false, dicasVistas: 0, viuSolucao: false, viuSolucaoAntes: false, atualizadoEm: agora };
}

export function comSubmissao(p: ProgressoExercicio, veredito: Veredito, agora: number): ProgressoExercicio {
  const tentativas = p.tentativas + 1;
  const novo: ProgressoExercicio = { ...p, tentativas, ultimoVeredito: veredito, atualizadoEm: agora };
  if (veredito === 'aceito' && !p.resolvido) {
    novo.resolvido = true;
    novo.resolvidoEm = agora;
    novo.tentativasAteResolver = tentativas;
  }
  return novo;
}

/** Dicas são mostradas em ordem: guarda quantas já foram abertas. */
export function comDicas(p: ProgressoExercicio, vistas: number, agora: number): ProgressoExercicio {
  return vistas <= p.dicasVistas ? p : { ...p, dicasVistas: vistas, atualizadoEm: agora };
}

export function comSolucaoVista(p: ProgressoExercicio, agora: number): ProgressoExercicio {
  if (p.viuSolucao) return p;
  return { ...p, viuSolucao: true, viuSolucaoAntes: !p.resolvido, atualizadoEm: agora };
}

/** Submissões erradas que ainda faltam para liberar a solução (0 = liberada). */
export function faltamParaSolucao(p: ProgressoExercicio | undefined, limite: number): number {
  if (!p) return limite;
  if (p.resolvido) return 0;
  return Math.max(0, limite - p.tentativas);
}
