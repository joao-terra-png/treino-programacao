// Modo Carreira: XP e cargo calculados das submissões (funções puras, testadas em carreira.test.ts).
// Nada disso é guardado: é a mesma ideia das estatísticas, então importar um backup dá o mesmo cargo.
import type { Submissao } from './progresso.ts';
import { TRILHA_PROBLEMAS } from './rotas.ts';

/** XP do primeiro acerto de cada exercício. Chamados (problemas gerais) valem mais: são o serviço do cargo. */
export const XP = { exercicio: 10, exercicioSemAjuda: 5, chamado: 30, chamadoSemAjuda: 15 } as const;

export const CARGOS = [
  { id: 'estagiario', nome: 'Estagiário', xp: 0 },
  { id: 'junior', nome: 'Júnior', xp: 300 },
  { id: 'pleno', nome: 'Pleno', xp: 1500 },
  { id: 'senior', nome: 'Sênior', xp: 5000 },
] as const;
export type Cargo = (typeof CARGOS)[number];
export type IdCargo = Cargo['id'];

/** Cargo a partir do qual chega um chamado de cada dificuldade. */
export const CARGO_DA_DIFICULDADE: Record<'facil' | 'medio' | 'dificil', IdCargo> = { facil: 'estagiario', medio: 'junior', dificil: 'pleno' };

export interface ExtratoXp {
  /** Exercícios das trilhas resolvidos, e quantos deles sem dica nem solução. */
  exercicios: number;
  exerciciosSemAjuda: number;
  /** Chamados (problemas gerais) resolvidos, e quantos sem ajuda. */
  chamados: number;
  chamadosSemAjuda: number;
  total: number;
}

/** Só o primeiro envio aceito de cada exercício conta; refazer não rende XP de novo. */
export function extratoXp(subs: Submissao[]): ExtratoXp {
  const primeiro = new Map<string, Submissao>();
  for (const s of subs) {
    if (s.veredito !== 'aceito') continue;
    const a = primeiro.get(s.exercicioId);
    if (!a || s.criadoEm < a.criadoEm) primeiro.set(s.exercicioId, s);
  }
  const e: ExtratoXp = { exercicios: 0, exerciciosSemAjuda: 0, chamados: 0, chamadosSemAjuda: 0, total: 0 };
  for (const s of primeiro.values()) {
    const semAjuda = s.dicasVistas === 0 && !s.viuSolucao;
    if (s.trilha === TRILHA_PROBLEMAS) {
      e.chamados++;
      if (semAjuda) e.chamadosSemAjuda++;
    } else {
      e.exercicios++;
      if (semAjuda) e.exerciciosSemAjuda++;
    }
  }
  e.total = e.exercicios * XP.exercicio + e.exerciciosSemAjuda * XP.exercicioSemAjuda
    + e.chamados * XP.chamado + e.chamadosSemAjuda * XP.chamadoSemAjuda;
  return e;
}

export interface Posicao {
  cargo: Cargo;
  /** Próximo cargo (undefined no último). */
  proximo: Cargo | undefined;
  /** XP que falta para o próximo (0 no último). */
  falta: number;
  /** Quanto do caminho até o próximo já foi feito (0..1; 1 no último). */
  fracao: number;
}

export function posicao(xp: number): Posicao {
  let i = 0;
  while (i + 1 < CARGOS.length && xp >= CARGOS[i + 1]!.xp) i++;
  const cargo = CARGOS[i]!;
  const proximo = CARGOS[i + 1];
  if (!proximo) return { cargo, proximo, falta: 0, fracao: 1 };
  return { cargo, proximo, falta: proximo.xp - xp, fracao: (xp - cargo.xp) / (proximo.xp - cargo.xp) };
}

/** O chamado já chegou para quem está neste cargo? */
export function chamadoLiberado(dificuldade: keyof typeof CARGO_DA_DIFICULDADE, cargo: IdCargo): boolean {
  const nivel = (id: IdCargo) => CARGOS.findIndex((c) => c.id === id);
  return nivel(cargo) >= nivel(CARGO_DA_DIFICULDADE[dificuldade]);
}
