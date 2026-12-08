// Tabela-verdade de uma expressão lógica (mesma sintaxe do pseudocódigo: e, ou, nao, xou, ->, <->).
// As colunas são as variáveis (na ordem em que aparecem) e cada subexpressão, da mais interna para fora.
import { analisarExpressao, ErroPseudo, type Expr } from './sintaxe.ts';

export interface TabelaVerdade {
  variaveis: string[];
  /** Subexpressões (texto como foi escrito), da mais interna para a expressão inteira (a última). */
  colunas: string[];
  /** Uma linha por combinação, começando com tudo V: valores das variáveis e depois das colunas. */
  linhas: { variaveis: boolean[]; colunas: boolean[] }[];
}

export const MAX_VARIAVEIS = 5;

/** "(q ou r)" -> "q ou r" (só quando os parênteses de fora fecham um no outro). */
export function semParenteses(s: string): string {
  let t = s.trim();
  for (;;) {
    if (!t.startsWith('(') || !t.endsWith(')')) return t;
    let nivel = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '(') nivel++;
      else if (t[i] === ')') nivel--;
      if (nivel === 0 && i < t.length - 1) return t;
    }
    t = t.slice(1, -1).trim();
  }
}
const OPS = new Set(['e', 'ou', 'xou', '->', '<->', 'nao']);

export function montarTabelaVerdade(texto: string): TabelaVerdade | { erro: string } {
  let raiz: Expr;
  try {
    raiz = analisarExpressao(texto);
  } catch (e) {
    if (e instanceof ErroPseudo) return { erro: `${e.message} (coluna ${e.coluna})` };
    throw e;
  }
  const variaveis: string[] = [];
  const nomes = new Map<string, string>();
  const subs: Expr[] = [];
  const vistos = new Set<string>();
  let erro: string | null = null;
  const visitar = (e: Expr) => {
    if (erro) return;
    if (e.k === 'var') {
      if (!nomes.has(e.nome)) { nomes.set(e.nome, e.fonte); variaveis.push(e.nome); }
      return;
    }
    if (e.k === 'logico') return;
    if ((e.k === 'bin' || e.k === 'un') && OPS.has(e.op)) {
      visitar(e.a);
      if (e.k === 'bin') visitar(e.b);
      const chave = semParenteses(e.fonte).replace(/\s+/g, ' ');
      if (!vistos.has(chave)) { vistos.add(chave); subs.push(e); }
      return;
    }
    erro = `"${e.fonte}" não é lógico: use só variáveis (p, q, r…), verdadeiro/falso e os conectivos e, ou, nao, xou, -> e <->`;
  };
  visitar(raiz);
  if (erro) return { erro };
  if (!variaveis.length) return { erro: 'a expressão não tem variáveis' };
  if (variaveis.length > MAX_VARIAVEIS) return { erro: `no máximo ${MAX_VARIAVEIS} variáveis (${2 ** MAX_VARIAVEIS} linhas)` };

  const avaliar = (e: Expr, val: Map<string, boolean>): boolean => {
    switch (e.k) {
      case 'var': return val.get(e.nome)!;
      case 'logico': return e.v;
      case 'un': return !avaliar(e.a, val);
      case 'bin': {
        const a = avaliar(e.a, val), b = avaliar(e.b, val);
        switch (e.op) {
          case 'e': return a && b;
          case 'ou': return a || b;
          case 'xou': return a !== b;
          case '->': return !a || b;
          default: return a === b;
        }
      }
      default: return false;
    }
  };
  const n = variaveis.length;
  const linhas = Array.from({ length: 2 ** n }, (_, k) => {
    // k = 0 -> tudo V; a primeira variável muda mais devagar.
    const vs = variaveis.map((_, j) => ((k >> (n - 1 - j)) & 1) === 0);
    const val = new Map(variaveis.map((v, j) => [v, vs[j]!]));
    return { variaveis: vs, colunas: subs.map((s) => avaliar(s, val)) };
  });
  return { variaveis: variaveis.map((v) => nomes.get(v) ?? v), colunas: subs.map((s) => semParenteses(s.fonte)), linhas };
}

/** Classificação da expressão pela última coluna. */
export function classificar(t: TabelaVerdade): 'tautologia' | 'contradicao' | 'contingencia' {
  const r = t.linhas.map((l) => l.colunas.at(-1) ?? false);
  return r.every(Boolean) ? 'tautologia' : r.some(Boolean) ? 'contingencia' : 'contradicao';
}

/** Duas expressões são equivalentes se as tabelas (com as mesmas variáveis) dão o mesmo resultado em toda linha. */
export function equivalentes(a: string, b: string): boolean | { erro: string } {
  const ta = montarTabelaVerdade(`(${a}) <-> (${b})`);
  if ('erro' in ta) return ta;
  return classificar(ta) === 'tautologia';
}

