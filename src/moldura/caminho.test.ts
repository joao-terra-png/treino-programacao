import { describe, expect, it } from 'vitest';
import { caminhoDe } from './caminho';
import { indice } from '../conteudo/indice-conteudo';

describe('caminhoDe', () => {
  it('início e páginas fixas', () => {
    expect(caminhoDe('/')).toEqual([{ rotulo: 'Início', rota: '/' }]);
    expect(caminhoDe('/estatisticas').map((s) => s.rotulo)).toEqual(['Estatísticas']);
    expect(caminhoDe('/historico/x').map((s) => s.rotulo)).toEqual(['Estatísticas', 'Histórico']);
  });
  it('trilha, tópico e exercício com os títulos do índice', () => {
    const tp = indice.trilhas.python!.topicos[0]!;
    const [ex, titulo] = tp.exercicios[0]!;
    expect(caminhoDe(`/trilha/python/${tp.id}/${ex}`)).toEqual([
      { rotulo: 'Python', rota: '/trilha/python' },
      { rotulo: tp.titulo, rota: `/trilha/python/${tp.id}` },
      { rotulo: titulo, rota: `/trilha/python/${tp.id}/${ex}` },
    ]);
  });
  it('problema pelo título', () => {
    const [id, titulo] = indice.problemas[0]!;
    expect(caminhoDe(`/problemas/${id}`)[1]?.rotulo).toBe(titulo);
  });
  it('Modo Carreira: caixa de entrada, chamado e atendimento', () => {
    expect(caminhoDe('/carreira/x/atender')).toEqual([
      { rotulo: 'Modo Carreira', rota: '/carreira' },
      { rotulo: 'Chamado', rota: '/carreira/x' },
      { rotulo: 'Atendimento', rota: '/carreira/x/atender' },
    ]);
  });
});
