import { useMemo } from 'react';
import { db, useConsulta } from '../dados/db';
import { indice } from '../conteudo/indice-conteudo';

/** Ids dos exercícios resolvidos (atualiza sozinho a cada envio). */
export function useResolvidos(): Set<string> | undefined {
  const progresso = useConsulta(() => db.progresso.toArray(), []);
  return useMemo(() => progresso && new Set(progresso.filter((p) => p.resolvido).map((p) => p.exercicioId)), [progresso]);
}

/** Resolvidos de uma trilha, contados pelo índice (mesma regra da página da trilha). */
export function resolvidosNaTrilha(resolvidos: Set<string>, trilha: string): number {
  if (trilha === 'problemas') return indice.problemas.filter(([id]) => resolvidos.has(id)).length;
  let n = 0;
  for (const tp of indice.trilhas[trilha]?.topicos ?? []) for (const [id] of tp.exercicios) if (resolvidos.has(id)) n++;
  return n;
}
