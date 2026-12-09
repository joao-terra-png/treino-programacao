// Balões de aviso (canto inferior direito, como os da bandeja do Windows 7) e os sons que os acompanham.
import { useSyncExternalStore } from 'react';
import { lerConfig } from '../config';
import { tocar, type Som } from '../sons/sons';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { indice } from '../conteudo/indice-conteudo';
import { db } from '../dados/db';
import type { Local } from '../dados/progresso';

export interface Aviso {
  id: number;
  tipo: 'aceito' | 'erro' | 'info';
  titulo: string;
  texto: string;
}

let avisos: Aviso[] = [];
let proximo = 1;
const ouvintes = new Set<() => void>();
const avisar = () => { for (const f of ouvintes) f(); };

/** Toca um som se os sons estiverem ligados nas configurações (desligados por padrão). */
export function som(s: Som, fator = 1) {
  const c = lerConfig();
  if (c.sons) tocar(s, c.volume * fator);
}

export function notificar(a: Omit<Aviso, 'id'>, somDoAviso?: Som, duracaoMs = 6000) {
  const novo = { ...a, id: proximo++ };
  avisos = [...avisos.slice(-2), novo];
  avisar();
  som(somDoAviso ?? (a.tipo === 'aceito' ? 'aceito' : a.tipo === 'erro' ? 'erro' : 'notificacao'));
  setTimeout(() => fecharAviso(novo.id), duracaoMs);
}

export function fecharAviso(id: number) {
  avisos = avisos.filter((a) => a.id !== id);
  avisar();
}

export function useAvisos(): Aviso[] {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => avisos);
}

/** Depois de um envio: balão com o resultado ("Tópico concluído" quando era o último que faltava). */
export async function avisarEnvio(r: ResultadoCorrecao, titulo: string, local: Local) {
  const total = r.casos.length + r.naoExecutados;
  const certos = r.casos.filter((c) => c.veredito === 'aceito').length;
  const casos = `${certos} de ${total} ${total === 1 ? 'caso passou' : 'casos passaram'}`;
  if (r.veredito !== 'aceito') {
    const pouco = r.veredito === 'timeout';
    notificar({ tipo: 'erro', titulo: pouco ? 'Tempo esgotado' : 'Ainda não', texto: `${titulo}: ${casos}. Os detalhes estão no resultado.` }, pouco ? 'aviso' : 'erro');
    return;
  }
  const topico = indice.trilhas[local.trilha]?.topicos.find((t) => t.id === local.topico);
  if (topico && topico.exercicios.length > 1) {
    const feitos = await db.progresso.where('[trilha+topico]').equals([local.trilha, local.topico]).filter((p) => p.resolvido).count();
    if (feitos >= topico.exercicios.length) {
      notificar({ tipo: 'aceito', titulo: 'Tópico concluído!', texto: `Você resolveu os ${topico.exercicios.length} exercícios de ${topico.titulo}.` }, 'concluido', 9000);
      return;
    }
  }
  notificar({ tipo: 'aceito', titulo: 'Aceito!', texto: `${titulo}: ${casos}.` });
}
