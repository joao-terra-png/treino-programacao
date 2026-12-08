import { describe, expect, it } from 'vitest';
import {
  agrupar, atividadePorDia, chaveDia, distribuicaoErros, estadoRevisao, gradeCalendario, porLinguagem, porTopico,
  porTrilha, resumo, revisarHoje, sequencias, topicosMaisFracos, INTERVALOS,
} from './estatisticas';
import type { ProgressoExercicio, Submissao } from './progresso';
import type { Veredito } from '../conteudo/correcao';
import type { Lang } from '../runners/types';

/** Data local (mês começando em 1) às 10h. */
const em = (a: number, m: number, d: number, h = 10) => new Date(a, m - 1, d, h).getTime();

let id = 0;
function sub(exercicioId: string, veredito: Veredito, criadoEm: number, extra: Partial<Submissao> = {}): Submissao {
  return {
    id: ++id, trilha: 'python', topico: 'lacos', exercicioId, titulo: exercicioId, linguagem: 'python' as Lang,
    veredito, casosAprovados: 0, casosTotal: 3, timeMs: 5, tempoGastoMs: 60_000, tentativa: 1, dicasVistas: 0,
    viuSolucao: false, codigo: '', criadoEm, ...extra,
  };
}

describe('agrupar', () => {
  const subs = [
    sub('a', 'resposta_errada', em(2026, 1, 1), { tentativa: 1 }),
    sub('a', 'aceito', em(2026, 1, 1, 11), { tentativa: 2 }),
    sub('b', 'aceito', em(2026, 1, 2), { linguagem: 'csharp', trilha: 'csharp', topico: 'metodos' }),
    sub('c', 'compile_error', em(2026, 1, 3)),
    sub('c', 'timeout', em(2026, 1, 3, 11)),
  ];

  it('conta envios, acertos, exercícios e média de tentativas por trilha', () => {
    const [cs, py] = agrupar(subs, porTrilha);
    expect(cs).toEqual({ chave: 'csharp', submissoes: 1, aceitas: 1, taxaAcerto: 1, tentados: 1, resolvidos: 1, mediaTentativas: 1 });
    expect(py).toEqual({ chave: 'python', submissoes: 4, aceitas: 1, taxaAcerto: 0.25, tentados: 2, resolvidos: 1, mediaTentativas: 2 });
  });

  it('agrupa por linguagem e por tópico', () => {
    expect(agrupar(subs, porLinguagem).map((g) => [g.chave, g.submissoes])).toEqual([['csharp', 1], ['python', 4]]);
    expect(agrupar(subs, porTopico).map((g) => g.chave)).toEqual(['csharp/metodos', 'python/lacos']);
  });

  it('a média de tentativas usa a ordem cronológica, não a do vetor', () => {
    const fora = [sub('x', 'aceito', em(2026, 1, 5)), sub('x', 'resposta_errada', em(2026, 1, 4)), sub('x', 'resposta_errada', em(2026, 1, 3))];
    expect(agrupar(fora, porTrilha)[0]!.mediaTentativas).toBe(3);
  });

  it('sem envios, sem grupos', () => {
    expect(agrupar([], porTrilha)).toEqual([]);
  });
});

describe('distribuição dos erros', () => {
  it('conta só os envios não aceitos, por tipo', () => {
    const subs = [sub('a', 'aceito', 1), sub('a', 'compile_error', 2), sub('a', 'compile_error', 3), sub('b', 'runtime_error', 4)];
    expect(distribuicaoErros(subs)).toEqual({ resposta_errada: 0, compile_error: 2, runtime_error: 1, timeout: 0 });
  });
});

describe('atividade e sequência de dias', () => {
  it('chaveDia usa o dia local', () => {
    expect(chaveDia(em(2026, 3, 9, 23))).toBe('2026-03-09');
    expect(chaveDia(em(2026, 3, 9, 0))).toBe('2026-03-09');
  });

  it('conta envios por dia', () => {
    const m = atividadePorDia([{ criadoEm: em(2026, 5, 1, 8) }, { criadoEm: em(2026, 5, 1, 22) }, { criadoEm: em(2026, 5, 3) }]);
    expect([...m]).toEqual([['2026-05-01', 2], ['2026-05-03', 1]]);
  });

  const dias = ['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02', '2026-03-05', '2026-03-07', '2026-03-08'];

  it('a sequência atual termina hoje (atravessando a virada do mês) e a maior é a mais longa', () => {
    expect(sequencias(dias, em(2026, 3, 8))).toEqual({ atual: 2, maior: 4 });
  });

  it('sem atividade hoje, a sequência de ontem ainda vale; anteontem já quebrou', () => {
    expect(sequencias(dias, em(2026, 3, 9)).atual).toBe(2);
    expect(sequencias(dias, em(2026, 3, 10)).atual).toBe(0);
  });

  it('sem dias, tudo zero', () => {
    expect(sequencias([], em(2026, 1, 1))).toEqual({ atual: 0, maior: 0 });
  });
});

describe('gradeCalendario', () => {
  it('53 semanas de domingo a sábado, terminando na semana de hoje', () => {
    const hoje = em(2026, 12, 9); // quarta-feira
    const grade = gradeCalendario(new Map([['2026-12-08', 3]]), hoje);
    expect(grade).toHaveLength(53);
    const ultima = grade[52]!;
    expect(ultima.map((c) => c.dia)).toEqual(['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12']);
    expect(ultima.map((c) => c.futuro)).toEqual([false, false, false, false, true, true, true]);
    expect(ultima[2]!.quantidade).toBe(3);
    expect(grade[0]![0]!.dia).toBe('2025-12-07');
    expect(new Date(em(2025, 12, 7)).getDay()).toBe(0);
  });
});

describe('tópicos mais fracos', () => {
  it('pior taxa primeiro, só com envios suficientes e sem os que já vão bem', () => {
    const g = (chave: string, submissoes: number, aceitas: number, tentados = 1, resolvidos = 1) =>
      ({ chave, submissoes, aceitas, taxaAcerto: aceitas / submissoes, tentados, resolvidos, mediaTentativas: null });
    const r = topicosMaisFracos([g('bom', 4, 4), g('pouco', 2, 0, 1, 0), g('ruim', 10, 1), g('medio', 4, 2, 2, 1), g('fraco-resolvido', 5, 4, 2, 1)]);
    expect(r.map((x) => x.chave)).toEqual(['ruim', 'medio', 'fraco-resolvido']);
  });
});

describe('revisão espaçada', () => {
  it('acertar de primeira, sem ajuda, joga a revisão para 7 dias', () => {
    const e = estadoRevisao([sub('a', 'aceito', em(2026, 1, 1), { tentativa: 1 })]);
    expect(e).toMatchObject({ resolvido: true, caixa: 2 });
    expect(chaveDia(e.proxima)).toBe('2026-01-08');
    expect(INTERVALOS[2]).toBe(7);
  });

  it('acertar depois de ver a solução revisa no dia seguinte', () => {
    const e = estadoRevisao([sub('a', 'resposta_errada', em(2026, 1, 1)), sub('a', 'aceito', em(2026, 1, 1, 12), { tentativa: 2, viuSolucao: true })]);
    expect(e.caixa).toBe(0);
    expect(chaveDia(e.proxima)).toBe('2026-01-02');
  });

  it('revisão feita na data sobe uma caixa; antes da data não conta; erro volta para a primeira', () => {
    const base = [sub('a', 'aceito', em(2026, 1, 1), { tentativa: 2 })]; // caixa 1: revisar em 3 dias
    expect(chaveDia(estadoRevisao(base).proxima)).toBe('2026-01-04');
    const cedo = [...base, sub('a', 'aceito', em(2026, 1, 2), { tentativa: 3 })];
    expect(estadoRevisao(cedo)).toMatchObject({ caixa: 1 });
    const naData = [...base, sub('a', 'aceito', em(2026, 1, 5), { tentativa: 3 })];
    expect(estadoRevisao(naData).caixa).toBe(2);
    expect(chaveDia(estadoRevisao(naData).proxima)).toBe('2026-01-12');
    const errou = [...naData, sub('a', 'resposta_errada', em(2026, 1, 6), { tentativa: 4 })];
    expect(estadoRevisao(errou).caixa).toBe(0);
    expect(chaveDia(estadoRevisao(errou).proxima)).toBe('2026-01-07');
  });

  it('a caixa não passa da última', () => {
    let t = em(2026, 1, 1);
    const subs = [sub('a', 'aceito', t, { tentativa: 1 })];
    for (let i = 0; i < 10; i++) {
      t = estadoRevisao(subs).proxima + 10 * 3600_000;
      subs.push(sub('a', 'aceito', t, { tentativa: i + 2 }));
    }
    expect(estadoRevisao(subs).caixa).toBe(INTERVALOS.length - 1);
  });

  it('revisarHoje: pendentes (mais recentes primeiro) e depois revisões vencidas (mais atrasadas primeiro)', () => {
    const subs = [
      sub('pendente-velho', 'resposta_errada', em(2026, 1, 2)),
      sub('pendente-novo', 'timeout', em(2026, 1, 9)),
      sub('vence-hoje', 'aceito', em(2026, 1, 9), { tentativa: 2 }), // caixa 1 -> 12/01
      sub('atrasado', 'aceito', em(2026, 1, 1), { viuSolucao: true }), // caixa 0 -> 02/01
      sub('em-dia', 'aceito', em(2026, 1, 10), { tentativa: 1 }), // caixa 2 -> 17/01
    ];
    const r = revisarHoje(subs, em(2026, 1, 12, 20));
    expect(r.map((x) => [x.exercicioId, x.motivo])).toEqual([
      ['pendente-novo', 'pendente'], ['pendente-velho', 'pendente'], ['atrasado', 'revisao'], ['vence-hoje', 'revisao'],
    ]);
    expect(r[0]).toMatchObject({ trilha: 'python', topico: 'lacos', titulo: 'pendente-novo' });
  });
});

describe('resumo', () => {
  it('soma envios, tempo e dias e usa o progresso para resolvidos e ajuda', () => {
    const subs = [sub('a', 'resposta_errada', em(2026, 1, 1)), sub('a', 'aceito', em(2026, 1, 2)), sub('b', 'aceito', em(2026, 1, 2, 15))];
    const p = (exercicioId: string, extra: Partial<ProgressoExercicio>): ProgressoExercicio => ({
      trilha: 'python', topico: 'lacos', exercicioId, titulo: exercicioId, tentativas: 1, resolvido: true, dicasVistas: 0,
      viuSolucao: false, viuSolucaoAntes: false, atualizadoEm: 0, tentativasAteResolver: 1, ...extra,
    });
    const r = resumo(subs, [p('a', { tentativas: 2, tentativasAteResolver: 2, dicasVistas: 1 }), p('b', {}), p('c', { resolvido: false, tentativasAteResolver: undefined, tentativas: 0 })]);
    expect(r).toEqual({
      submissoes: 3, aceitas: 2, taxaAcerto: 2 / 3, tentados: 2, resolvidos: 2, resolvidosSemAjuda: 1,
      mediaTentativas: 1.5, tempoGastoMs: 180_000, diasAtivos: 2,
    });
  });
});
