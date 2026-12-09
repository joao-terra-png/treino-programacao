import { describe, expect, it } from 'vitest';
import { buscar, indice, totalDaTrilha } from './indice-conteudo';

describe('índice do conteúdo', () => {
  it('tem as trilhas com tópicos e exercícios', () => {
    expect(Object.keys(indice.trilhas)).toEqual(expect.arrayContaining(['python', 'csharp', 'c', 'logica', 'aed']));
    expect(totalDaTrilha('python')).toBeGreaterThan(50);
    expect(totalDaTrilha('problemas')).toBe(indice.problemas.length);
  });
  it('busca sem acento e por várias palavras', () => {
    const r = buscar('distancias bfs');
    expect(r[0]?.titulo).toMatch(/Distâncias/);
    expect(r[0]?.rota).toMatch(/^\/trilha\/aed\//);
    expect(buscar('   ')).toEqual([]);
  });
});
