import { describe, expect, it } from 'vitest';
import { gerarFluxograma } from './fluxograma';
import { rastrear } from './execucao';
import { analisar } from './sintaxe';

const PROGRAMAS: [string, string, string][] = [
  ['sequência', 'var a, b: inteiro\ninicio\n  leia(a)\n  b <- a * 2\n  escreval(b)\nfimalgoritmo', '3'],
  ['se/senao aninhados', 'var n: inteiro\ninicio\n  leia(n)\n  se n > 0 entao\n    se n > 10 entao\n      escreval("grande")\n    senao\n      escreval("pequeno")\n    fimse\n  senao\n    escreval("não positivo")\n  fimse\nfimalgoritmo', '5'],
  ['se sem senao', 'var n: inteiro\ninicio\n  leia(n)\n  se n < 0 entao\n    n <- -n\n  fimse\n  escreval(n)\nfimalgoritmo', '-4'],
  ['laços', 'var i, s: inteiro\ninicio\n  para i de 1 ate 3 faca\n    s <- s + i\n  fimpara\n  enquanto s > 0 faca\n    s <- s - 4\n  fimenquanto\n  repita\n    s <- s + 1\n  ate s >= 2\n  escreval(s)\nfimalgoritmo', ''],
  ['escolha', 'var d: inteiro\ninicio\n  leia(d)\n  escolha d\n  caso 1\n    escreval("dom")\n  caso 7\n    escreval("sáb")\n  outrocaso\n    escreval("útil")\n  fimescolha\nfimalgoritmo', '7'],
  ['laço dentro de se', 'var i, n: inteiro\ninicio\n  leia(n)\n  se n > 0 entao\n    para i de 1 ate n faca\n      escreva(i)\n    fimpara\n  fimse\nfimalgoritmo', '3'],
];

describe('fluxograma', () => {
  for (const [nome, codigo, entrada] of PROGRAMAS) {
    it(`${nome}: todo passo do programa acende um nó, e os nós não se sobrepõem`, () => {
      const f = gerarFluxograma(analisar(codigo));
      const ids = new Set(f.nos.map((n) => n.id));
      expect(ids.size).toBe(f.nos.length);
      const r = rastrear(codigo, entrada);
      expect(r.erro).toBeUndefined();
      for (const e of r.eventos) expect(ids.has(e.no), `nó ${e.no} (${e.tipo}, linha ${e.linha})`).toBe(true);
      for (const a of f.nos) {
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x + a.w).toBeLessThanOrEqual(f.largura);
        for (const b of f.nos) {
          if (a === b) continue;
          const separados = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
          expect(separados, `${a.texto} × ${b.texto}`).toBe(true);
        }
      }
    });
  }
});
