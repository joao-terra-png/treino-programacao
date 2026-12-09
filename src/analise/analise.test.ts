import { describe, expect, it } from 'vitest';
import { formatarDuracao, niveisRecursao, potencia, teoremaMestre } from './complexidade';
import { ajustarConstante, ALGORITMOS_MEDIDOS, tamanhos, vetorAleatorio } from './medicao';

describe('Teorema Mestre', () => {
  it('casos clássicos', () => {
    expect(teoremaMestre(2, 2, 1)).toMatchObject({ caso: 2, resultado: 'Θ(n log n)' }); // merge sort
    expect(teoremaMestre(1, 2, 0)).toMatchObject({ caso: 2, resultado: 'Θ(log n)' }); // busca binária
    expect(teoremaMestre(8, 2, 2)).toMatchObject({ caso: 1, resultado: 'Θ(n³)' });
    expect(teoremaMestre(2, 2, 0)).toMatchObject({ caso: 1, resultado: 'Θ(n)' });
    expect(teoremaMestre(2, 2, 2)).toMatchObject({ caso: 3, resultado: 'Θ(n²)' });
    expect(teoremaMestre(3, 2, 1).resultado).toBe('Θ(n^1,58)'); // Karatsuba
    expect(teoremaMestre(4, 2, 2)).toMatchObject({ caso: 2, resultado: 'Θ(n² log n)' });
  });

  it('rejeita parâmetros fora das condições', () => {
    expect(() => teoremaMestre(0.5, 2, 1)).toThrow();
    expect(() => teoremaMestre(2, 1, 1)).toThrow();
  });

  it('níveis da árvore de recursão', () => {
    const niveis = niveisRecursao(2, 2, 1, 16);
    expect(niveis.map((x) => x.nos)).toEqual([1, 2, 4, 8, 16]);
    expect(niveis.every((x) => x.custo === 16)).toBe(true); // caso 2: todo nível custa n
  });

  it('formatação', () => {
    expect(potencia(1)).toBe('n');
    expect(potencia(2)).toBe('n²');
    expect(potencia(0)).toBe('1');
    expect(formatarDuracao(0.0015)).toBe('1,5 ms');
    expect(formatarDuracao(1e30)).toBe('mais que a idade do universo');
  });
});

describe('medição empírica', () => {
  it('as ordenações ordenam de verdade', () => {
    for (const a of ALGORITMOS_MEDIDOS.filter((x) => !x.id.startsWith('busca'))) {
      const v = vetorAleatorio(500, 3);
      a.rodar(v);
      expect(v, a.id).toEqual([...v].sort((x, y) => x - y));
    }
  });

  it('as contagens seguem a curva teórica', () => {
    const conta = (id: string, n: number) => ALGORITMOS_MEDIDOS.find((a) => a.id === id)!.rodar(vetorAleatorio(n, 1));
    expect(conta('selection', 100)).toBe(4950);
    expect(conta('busca-linear', 1000)).toBe(1000);
    expect(conta('busca-binaria', 1024)).toBe(11);
    // n log n: dobrar n pouco mais que dobra as comparações; n²: quadruplica.
    const r = conta('merge', 8000) / conta('merge', 4000);
    expect(r).toBeGreaterThan(2);
    expect(r).toBeLessThan(2.3);
    expect(conta('insertion', 2000) / conta('insertion', 1000)).toBeGreaterThan(3.5);
  });

  it('ajuste da constante', () => {
    const pontos: [number, number][] = [1, 2, 3, 4].map((n) => [n, 3 * n * n]);
    expect(ajustarConstante(pontos, (n) => n * n)).toBeCloseTo(3);
    expect(tamanhos(800)).toEqual([100, 200, 300, 400, 500, 600, 700, 800]);
  });
});
