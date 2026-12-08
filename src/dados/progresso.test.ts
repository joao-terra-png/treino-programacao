import { describe, expect, it } from 'vitest';
import { comDicas, comSolucaoVista, comSubmissao, faltamParaSolucao, progressoVazio } from './progresso';

const local = { trilha: 'python', topico: 'lacos', exercicioId: 'py-lacos-01', titulo: 'Contagem' };

describe('progresso de um exercício', () => {
  it('conta tentativas e registra a primeira vez que acertou', () => {
    let p = progressoVazio(local, 0);
    p = comSubmissao(p, 'resposta_errada', 1);
    p = comSubmissao(p, 'runtime_error', 2);
    expect(p).toMatchObject({ tentativas: 2, resolvido: false, ultimoVeredito: 'runtime_error' });
    p = comSubmissao(p, 'aceito', 3);
    expect(p).toMatchObject({ tentativas: 3, resolvido: true, resolvidoEm: 3, tentativasAteResolver: 3 });
    // Errar depois de resolvido não "desresolve".
    p = comSubmissao(p, 'resposta_errada', 4);
    expect(p).toMatchObject({ tentativas: 4, resolvido: true, resolvidoEm: 3, tentativasAteResolver: 3, ultimoVeredito: 'resposta_errada' });
  });

  it('libera a solução depois de N tentativas ou ao acertar', () => {
    expect(faltamParaSolucao(undefined, 3)).toBe(3);
    let p = progressoVazio(local, 0);
    p = comSubmissao(p, 'resposta_errada', 1);
    expect(faltamParaSolucao(p, 3)).toBe(2);
    p = comSubmissao(comSubmissao(p, 'resposta_errada', 2), 'timeout', 3);
    expect(faltamParaSolucao(p, 3)).toBe(0);
    expect(faltamParaSolucao(comSubmissao(progressoVazio(local, 0), 'aceito', 1), 3)).toBe(0);
    expect(faltamParaSolucao(progressoVazio(local, 0), 0)).toBe(0);
  });

  it('dicas só aumentam', () => {
    const p = comDicas(progressoVazio(local, 0), 2, 1);
    expect(p.dicasVistas).toBe(2);
    expect(comDicas(p, 1, 2)).toBe(p);
  });

  it('registra se viu a solução antes de resolver', () => {
    const antes = comSolucaoVista(progressoVazio(local, 0), 1);
    expect(antes).toMatchObject({ viuSolucao: true, viuSolucaoAntes: true });
    const depois = comSolucaoVista(comSubmissao(progressoVazio(local, 0), 'aceito', 1), 2);
    expect(depois).toMatchObject({ viuSolucao: true, viuSolucaoAntes: false });
    expect(comSolucaoVista(depois, 3)).toBe(depois);
  });
});
