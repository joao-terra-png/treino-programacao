import { useMemo } from 'react';
import { db, useConsulta } from '../dados/db';
import { indice } from '../conteudo/indice-conteudo';

/**
 * Ids dos exercícios resolvidos (atualiza sozinho a cada envio) e "trilha/tópico" das teorias lidas
 * (o guia sem exercícios conta como completo quando é lido: ver topicoCompleto).
 */
export function useResolvidos(): Set<string> | undefined {
  const progresso = useConsulta(() => db.progresso.toArray(), []);
  const teorias = useConsulta(() => db.teoria.toArray(), []);
  return useMemo(() => progresso && teorias && new Set([
    ...progresso.filter((p) => p.resolvido).map((p) => p.exercicioId),
    ...teorias.map((t) => t.chave),
  ]), [progresso, teorias]);
}

/** Estação completa: todos os exercícios resolvidos; num guia (sem exercícios), a teoria lida. */
export function topicoCompleto(resolvidos: Set<string>, trilha: string, tp: { id: string; exercicios: [string, string][] }): boolean {
  return tp.exercicios.length ? tp.exercicios.every(([id]) => resolvidos.has(id)) : resolvidos.has(`${trilha}/${tp.id}`);
}

/** Resolvidos de uma trilha, contados pelo índice (mesma regra da página da trilha). */
export function resolvidosNaTrilha(resolvidos: Set<string>, trilha: string): number {
  if (trilha === 'problemas') return indice.problemas.filter(([id]) => resolvidos.has(id)).length;
  let n = 0;
  for (const tp of indice.trilhas[trilha]?.topicos ?? []) for (const [id] of tp.exercicios) if (resolvidos.has(id)) n++;
  return n;
}
