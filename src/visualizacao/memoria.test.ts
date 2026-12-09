import { describe, expect, it } from 'vitest';
import { criarMemoria, tamanhoDe } from './memoria';
import { VISUALIZACOES_MEMORIA } from './algoritmos/memoria-c';
import { todosOsPassos, type DesenhoMemoria } from './tipos';

describe('máquina de memória', () => {
  it('tamanhos', () => {
    expect(tamanhoDe('int')).toBe(4);
    expect(tamanhoDe('double')).toBe(8);
    expect(tamanhoDe('char')).toBe(1);
    expect(tamanhoDe('No *')).toBe(8);
  });

  it('vetores têm endereços seguidos e ponteiros guardam o endereço do alvo', () => {
    const m = criarMemoria();
    m.quadro('main');
    m.vetor('v', 'int', ['1', '2', '3']);
    const e0 = parseInt(m.endereco('v[0]'), 16);
    expect(parseInt(m.endereco('v[2]'), 16)).toBe(e0 + 8);
    m.variavel('p', 'int *');
    m.apontar('p', 'v[1]');
    expect(m.valor('p')).toBe(m.endereco('v[1]'));
    expect(m.alvo('p')).toBe(m.id('v[1]'));
    expect(m.foto().setas).toEqual([{ de: m.id('p'), para: m.id('v[1]') }]);
    m.apontar('p', null);
    expect(m.valor('p')).toBe('NULL');
    expect(m.foto().setas).toEqual([]);
  });

  it('a pilha cresce para baixo e o quadro some no retorno', () => {
    const m = criarMemoria();
    m.quadro('main');
    m.variavel('x', 'int', '1');
    m.quadro('f');
    m.variavel('x', 'int', '2');
    expect(m.valor('x')).toBe('2');
    expect(m.valor('main:x')).toBe('1');
    expect(parseInt(m.endereco('x'), 16)).toBeLessThan(parseInt(m.endereco('main:x'), 16));
    m.sair();
    expect(m.valor('x')).toBe('1');
    expect(m.foto().pilha.map((q) => q.nome)).toEqual(['main']);
  });

  it('malloc, campos de struct e free', () => {
    const m = criarMemoria();
    m.quadro('main');
    m.variavel('p', 'No *');
    const b = m.malloc('No', 1, { campos: [['valor', 'int'], ['prox', 'No *']] });
    m.apontar('p', b);
    m.mudar(`${b}.valor`, '7');
    m.apontar(`${b}.prox`, null);
    let f = m.foto();
    expect(f.heap[0]!.celulas.map((c) => c.valor)).toEqual(['7', 'NULL']);
    m.free(b);
    f = m.foto();
    expect(f.heap[0]!.liberado).toBe(true);
    // O ponteiro continua apontando (pendurado) até alguém mudar.
    expect(f.setas).toEqual([{ de: m.id('p'), para: b }]);
  });

  it('referências inexistentes dão erro claro', () => {
    const m = criarMemoria();
    m.quadro('main');
    expect(() => m.valor('nada')).toThrow(/não existe/);
  });
});

describe('visualizações de memória', () => {
  for (const vis of VISUALIZACOES_MEMORIA) {
    it(`${vis.id}: roda até o fim, setas válidas e saída final`, () => {
      const passos = todosOsPassos(vis, vis.entrada.tipo === 'numeros' ? { numeros: vis.entrada.campos.map((c) => c.padrao) } : {});
      expect(passos.length).toBeGreaterThan(3);
      for (const p of passos) {
        const mem = p.desenhos.find((d): d is DesenhoMemoria => d.tipo === 'memoria')!;
        const ids = new Set<string>();
        for (const q of mem.pilha) for (const v of q.vars) { if (v.id) ids.add(v.id); for (const c of v.celulas) ids.add(c.id); }
        for (const b of mem.heap) { ids.add(b.id); for (const c of b.celulas) ids.add(c.id); }
        for (const e of mem.estaticos ?? []) { ids.add(e.id); for (const c of e.celulas) ids.add(c.id); }
        for (const s of mem.setas) {
          expect(ids.has(s.de), `${vis.id}: origem ${s.de}`).toBe(true);
          expect(ids.has(s.para), `${vis.id}: alvo ${s.para}`).toBe(true);
        }
      }
    });
  }

  it('as saídas batem com o que o programa em C imprimiria', () => {
    const saida = (id: string) => todosOsPassos(VISUALIZACOES_MEMORIA.find((v) => v.id === id)!, { numeros: [4] }).at(-1)!.saida;
    expect(saida('mem-troca')).toBe('3 7\n7 3\n');
    expect(saida('mem-ponteiros')).toBe('10\n160\n');
    expect(saida('mem-vetor-funcao')).toBe('34\n');
    expect(saida('mem-laco')).toBe('6\n');
    expect(saida('mem-string')).toBe('Ena oi 3\n');
    expect(saida('mem-global')).toBe('10 20 2\n');
    expect(saida('mem-arquivo')).toBe('16\n');
    expect(saida('mem-lista')).toBe('5 7 3 ');
  });
});
