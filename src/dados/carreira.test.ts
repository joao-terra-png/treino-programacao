import { describe, expect, it } from 'vitest';
import { CARGOS, chamadoLiberado, extratoXp, posicao, XP } from './carreira';
import type { Submissao } from './progresso';
import type { Veredito } from '../conteudo/correcao';
import type { Lang } from '../runners/types';

let id = 0;
function sub(exercicioId: string, veredito: Veredito, criadoEm: number, extra: Partial<Submissao> = {}): Submissao {
  return {
    id: ++id, trilha: 'python', topico: 'lacos', exercicioId, titulo: exercicioId, linguagem: 'python' as Lang,
    veredito, casosAprovados: 0, casosTotal: 3, timeMs: 5, tempoGastoMs: 1000, tentativa: 1, dicasVistas: 0,
    viuSolucao: false, codigo: '', criadoEm, ...extra,
  };
}

describe('extratoXp', () => {
  it('conta só o primeiro acerto de cada exercício, com bônus sem ajuda', () => {
    const e = extratoXp([
      sub('a', 'resposta_errada', 1),
      sub('a', 'aceito', 2),
      sub('a', 'aceito', 3), // refazer não rende de novo
      sub('b', 'aceito', 4, { dicasVistas: 1 }),
      sub('c', 'compile_error', 5),
      sub('mochila', 'aceito', 6, { trilha: 'problemas', topico: 'programacao-dinamica' }),
      sub('ilhas', 'aceito', 7, { trilha: 'problemas', topico: 'grafos', viuSolucao: true }),
    ]);
    expect(e).toEqual({
      exercicios: 2, exerciciosSemAjuda: 1, chamados: 2, chamadosSemAjuda: 1,
      total: 2 * XP.exercicio + XP.exercicioSemAjuda + 2 * XP.chamado + XP.chamadoSemAjuda,
    });
  });

  it('vale o acerto mais antigo, em qualquer ordem (backup mesclado)', () => {
    const e = extratoXp([sub('a', 'aceito', 9, { dicasVistas: 2 }), sub('a', 'aceito', 3)]);
    expect(e.exerciciosSemAjuda).toBe(1);
  });

  it('sem submissões, zero', () => {
    expect(extratoXp([]).total).toBe(0);
  });
});

describe('posicao', () => {
  it('começa como estagiário', () => {
    expect(posicao(0)).toMatchObject({ cargo: { id: 'estagiario' }, proximo: { id: 'junior' }, falta: 300, fracao: 0 });
  });

  it('sobe no limite exato e calcula o caminho até o próximo', () => {
    expect(posicao(300).cargo.id).toBe('junior');
    expect(posicao(900)).toMatchObject({ cargo: { id: 'junior' }, falta: 600, fracao: 0.5 });
  });

  it('o último cargo não tem próximo', () => {
    expect(posicao(CARGOS[3].xp + 1)).toMatchObject({ cargo: { id: 'senior' }, proximo: undefined, falta: 0, fracao: 1 });
  });
});

describe('chamadoLiberado', () => {
  it('fáceis desde o começo, médios a partir de júnior, difíceis a partir de pleno', () => {
    expect(chamadoLiberado('facil', 'estagiario')).toBe(true);
    expect(chamadoLiberado('medio', 'estagiario')).toBe(false);
    expect(chamadoLiberado('medio', 'junior')).toBe(true);
    expect(chamadoLiberado('dificil', 'junior')).toBe(false);
    expect(chamadoLiberado('dificil', 'senior')).toBe(true);
  });
});
