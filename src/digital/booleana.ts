// Lógica booleana para os mapas de Karnaugh, as expressões e os circuitos (sem DOM: testes e validador usam).
// Portado do boolmin.js do "Guia LD e AOC1" (MIT, mesmo autor): cubos como strings MSB primeiro ('1', '0', '-'),
// Quine-McCluskey com cobertura mínima exata (menos termos, depois menos literais) e o leitor de expressões.

export type Ast =
  | { op: 'var'; nome: string }
  | { op: 'const'; v: 0 | 1 }
  | { op: 'not'; a: Ast }
  | { op: 'and' | 'or' | 'xor'; a: Ast; b: Ast };

export const toBits = (m: number, n: number) => m.toString(2).padStart(n, '0');

export function cuboCobre(cubo: string, m: number): boolean {
  const n = cubo.length;
  for (let i = 0; i < n; i++) {
    const bit = (m >> (n - 1 - i)) & 1;
    if (cubo[i] !== '-' && Number(cubo[i]) !== bit) return false;
  }
  return true;
}

export const literais = (cubo: string) => [...cubo].filter((c) => c !== '-').length;

function combinar(a: string, b: string): string | null {
  let dif = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    if (a[i] === '-' || b[i] === '-' || dif >= 0) return null;
    dif = i;
  }
  return dif < 0 ? null : `${a.slice(0, dif)}-${a.slice(dif + 1)}`;
}

function implicantesPrimos(n: number, uns: number[], dcs: number[]): string[] {
  let atual = [...new Set([...uns, ...dcs])].map((m) => toBits(m, n));
  const primos = new Set<string>();
  while (atual.length) {
    const usados = new Set<string>(), prox = new Set<string>();
    for (let i = 0; i < atual.length; i++) {
      for (let j = i + 1; j < atual.length; j++) {
        const c = combinar(atual[i]!, atual[j]!);
        if (c) { prox.add(c); usados.add(atual[i]!); usados.add(atual[j]!); }
      }
    }
    for (const c of atual) if (!usados.has(c)) primos.add(c);
    atual = [...prox];
  }
  return [...primos].sort(ordemCubo);
}

function ordemCubo(a: string, b: string) {
  const la = literais(a), lb = literais(b);
  if (la !== lb) return la - lb;
  return a < b ? 1 : a > b ? -1 : 0;
}

function* combinacoes<T>(v: T[], k: number, inicio = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = inicio; i <= v.length - (k - acc.length); i++) {
    acc.push(v[i]!);
    yield* combinacoes(v, k, i + 1, acc);
    acc.pop();
  }
}

export interface Minimizacao {
  /** Implicantes primos que cobrem algum 1. */
  primos: string[];
  essenciais: string[];
  /** Uma cobertura mínima (menos termos e, entre essas, menos literais). */
  melhor: string[];
  termos: number;
  literais: number;
}

/** Soma de produtos mínima (exata: tenta coberturas de tamanho crescente; serve até 4–5 variáveis). */
export function minimizarSOP(n: number, uns: number[], dcs: number[] = []): Minimizacao {
  uns = [...new Set(uns)].sort((a, b) => a - b);
  dcs = [...new Set(dcs)].filter((d) => !uns.includes(d));
  if (!uns.length) return { primos: [], essenciais: [], melhor: [], termos: 0, literais: 0 };
  const primos = implicantesPrimos(n, uns, dcs).filter((p) => uns.some((m) => cuboCobre(p, m)));
  const cobrem = new Map(uns.map((m) => [m, primos.filter((p) => cuboCobre(p, m))]));
  const essenciais = primos.filter((p) => uns.some((m) => cobrem.get(m)!.length === 1 && cobrem.get(m)![0] === p));
  const faltam = uns.filter((m) => !essenciais.some((p) => cuboCobre(p, m)));
  let melhor = essenciais.slice();
  if (faltam.length) {
    const cand = primos.filter((p) => !essenciais.includes(p) && faltam.some((m) => cuboCobre(p, m)));
    let achada: string[] | null = null;
    let menos = Infinity;
    for (let k = 1; k <= cand.length && !achada; k++) {
      for (const sub of combinacoes(cand, k)) {
        if (!faltam.every((m) => sub.some((p) => cuboCobre(p, m)))) continue;
        const l = sub.reduce((s, p) => s + literais(p), 0);
        if (l < menos) { menos = l; achada = sub; }
      }
    }
    melhor = essenciais.concat(achada ?? []).sort(ordemCubo);
  }
  return { primos, essenciais, melhor, termos: melhor.length, literais: melhor.reduce((s, p) => s + literais(p), 0) };
}

/** Produto de um cubo com os nomes ("AB'C"); cubo só de '-' é a constante 1. */
export function produto(cubo: string, nomes: string[]): string {
  const s = [...cubo].map((c, i) => (c === '-' ? '' : c === '1' ? nomes[i] : `${nomes[i]}'`)).join('');
  return s || '1';
}
export const somaDeProdutos = (cubos: string[], nomes: string[]) => (cubos.length ? cubos.map((c) => produto(c, nomes)).join(' + ') : '0');

/** Código Gray de 1 e 2 bits (ordem das linhas e colunas do mapa). */
export const GRAY: Record<1 | 2, number[]> = { 1: [0, 1], 2: [0, 1, 3, 2] };

/** Mapa de 2 a 4 variáveis: linhas com as primeiras variáveis, colunas com as outras (código Gray). */
export function layoutMapa(n: number) {
  if (n < 2 || n > 4) throw new Error('mapa de Karnaugh: 2 a 4 variáveis');
  const bitsLinha = (n === 4 ? 2 : 1) as 1 | 2;
  const bitsColuna = (n === 2 ? 1 : 2) as 1 | 2;
  return {
    linhas: 1 << bitsLinha, colunas: 1 << bitsColuna, bitsLinha, bitsColuna,
    /** Mintermo da célula (linha, coluna). */
    celula: (l: number, c: number) => (GRAY[bitsLinha][l]! << bitsColuna) | GRAY[bitsColuna][c]!,
    codigoLinha: (l: number) => toBits(GRAY[bitsLinha][l]!, bitsLinha),
    codigoColuna: (c: number) => toBits(GRAY[bitsColuna][c]!, bitsColuna),
  };
}

// ---------------------------------------------------------------- expressões

type Token = { t: 'id'; v: string } | { t: 'const'; v: 0 | 1 } | { t: 'or' | 'and' | 'xor' | 'not' | 'linha' | '(' | ')' };

function tokens(src: string): Token[] {
  const s = src.replace(/[’´`]/g, "'");
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i]!;
    if (/\s/.test(ch)) { i++; continue; }
    const m = /^[A-Za-z]\d*/.exec(s.slice(i));
    if (m) { out.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
    if (ch === '0' || ch === '1') { out.push({ t: 'const', v: Number(ch) as 0 | 1 }); i++; continue; }
    if ('+|∨'.includes(ch)) { out.push({ t: 'or' }); i++; continue; }
    if ('·*&.∧'.includes(ch)) { out.push({ t: 'and' }); i++; continue; }
    if ('⊕^'.includes(ch)) { out.push({ t: 'xor' }); i++; continue; }
    if ('~!¬'.includes(ch)) { out.push({ t: 'not' }); i++; continue; }
    if (ch === "'") { out.push({ t: 'linha' }); i++; continue; }
    if (ch === '(' || ch === ')') { out.push({ t: ch }); i++; continue; }
    throw new SyntaxError(`símbolo inesperado "${ch}" na posição ${i + 1}`);
  }
  return out;
}

/**
 * Lê "AB' + C", "A·B + ~C", "(A+B)(A'+C)", "A ⊕ B": variáveis são uma letra (e dígitos: x1, x2), letras
 * juntas multiplicam, ' depois nega e +, ·, ⊕ (ou ^), ~/!/¬ funcionam.
 */
export function lerExpressao(src: string): Ast {
  const tk = tokens(src);
  let p = 0;
  const comer = (t: Token['t']) => (tk[p]?.t === t ? tk[p++] : null);
  const comecaTermo = (t?: Token) => !!t && (t.t === 'id' || t.t === 'const' || t.t === '(' || t.t === 'not');
  const ou = (): Ast => { let a = xou(); while (comer('or')) a = { op: 'or', a, b: xou() }; return a; };
  const xou = (): Ast => { let a = e(); while (comer('xor')) a = { op: 'xor', a, b: e() }; return a; };
  const e = (): Ast => {
    let a = un();
    for (;;) {
      if (comer('and') || comecaTermo(tk[p])) { a = { op: 'and', a, b: un() }; continue; }
      return a;
    }
  };
  const un = (): Ast => {
    if (comer('not')) return { op: 'not', a: un() };
    let a = prim();
    while (comer('linha')) a = { op: 'not', a };
    return a;
  };
  const prim = (): Ast => {
    const t = tk[p++];
    if (!t) throw new SyntaxError('a expressão terminou cedo');
    if (t.t === 'id') return { op: 'var', nome: t.v.toUpperCase() };
    if (t.t === 'const') return { op: 'const', v: t.v };
    if (t.t === '(') { const x = ou(); if (!comer(')')) throw new SyntaxError('falta fechar um parêntese'); return x; }
    throw new SyntaxError('faltou um termo (uma variável, 0, 1 ou um parêntese)');
  };
  if (!tk.length) throw new SyntaxError('expressão vazia');
  const ast = ou();
  if (p < tk.length) throw new SyntaxError('sobrou algo depois do fim da expressão (um parêntese a mais?)');
  return ast;
}

export function variaveisDe(ast: Ast, acc = new Set<string>()): Set<string> {
  if (ast.op === 'var') acc.add(ast.nome);
  if ('a' in ast) variaveisDe(ast.a, acc);
  if ('b' in ast) variaveisDe(ast.b, acc);
  return acc;
}

export function avaliar(ast: Ast, env: Record<string, number>): 0 | 1 {
  switch (ast.op) {
    case 'var': {
      const v = env[ast.nome];
      if (v === undefined) throw new Error(`a variável ${ast.nome} não existe aqui`);
      return v ? 1 : 0;
    }
    case 'const': return ast.v;
    case 'not': return avaliar(ast.a, env) ? 0 : 1;
    case 'and': return (avaliar(ast.a, env) & avaliar(ast.b, env)) as 0 | 1;
    case 'or': return (avaliar(ast.a, env) | avaliar(ast.b, env)) as 0 | 1;
    case 'xor': return (avaliar(ast.a, env) ^ avaliar(ast.b, env)) as 0 | 1;
  }
}

/** Tabela-verdade: nomes[0] é o bit mais significativo; 2^n saídas. */
export function tabelaDe(ast: Ast, nomes: string[]): (0 | 1)[] {
  const n = nomes.length;
  return Array.from({ length: 1 << n }, (_, m) => avaliar(ast, Object.fromEntries(nomes.map((v, i) => [v, (m >> (n - 1 - i)) & 1]))));
}

/** Custo de uma soma de produtos (termos e literais), ou null se não for soma de produtos. */
export function custoSOP(ast: Ast): { termos: number; literais: number } | null {
  const achatar = (x: Ast, op: 'or' | 'and', acc: Ast[]): Ast[] => {
    if (x.op === op) { achatar(x.a, op, acc); achatar(x.b, op, acc); } else acc.push(x);
    return acc;
  };
  const literal = (x: Ast) => x.op === 'var' || (x.op === 'not' && x.a.op === 'var') || x.op === 'const';
  let lits = 0;
  const termos = achatar(ast, 'or', []);
  for (const t of termos) {
    const ls = achatar(t, 'and', []);
    if (!ls.every(literal)) return null;
    lits += ls.filter((l) => l.op !== 'const').length;
  }
  return { termos: termos.length, literais: lits };
}

/** Uma função booleana: nomes das entradas, mintermos com 1 e "tanto faz" (don't care). */
export interface Funcao { nomes: string[]; uns: number[]; dcs: number[] }

/**
 * "m(1,3,5) d(0,2)" (mintermos e don't cares) ou uma expressão ("A'B + C"). Os nomes vêm de `nomes`; sem eles, das
 * variáveis da expressão em ordem alfabética, ou A, B, C… (quantas o maior mintermo pedir, no mínimo 2).
 */
export function lerFuncao(texto: string, nomes?: string[]): Funcao {
  const m = /^\s*(?:Σ|soma)?\s*m\s*\(([^)]*)\)\s*(?:\+?\s*d\s*\(([^)]*)\))?\s*$/i.exec(texto);
  if (m) {
    const lista = (s?: string) => (s ?? '').split(/[\s,]+/).filter(Boolean).map((x) => {
      const v = Number(x);
      if (!Number.isInteger(v) || v < 0) throw new SyntaxError(`mintermo "${x}" inválido`);
      return v;
    });
    const uns = lista(m[1]), dcs = lista(m[2]);
    const maior = Math.max(0, ...uns, ...dcs);
    let n = 2;
    while (1 << n <= maior) n++;
    const ns = nomes ?? 'ABCDE'.slice(0, n).split('');
    if (maior >= 1 << ns.length) throw new SyntaxError(`mintermo ${maior} não cabe em ${ns.length} variáveis`);
    return { nomes: ns, uns, dcs };
  }
  const ast = lerExpressao(texto);
  const ns = nomes ?? [...variaveisDe(ast)].sort();
  const t = tabelaDe(ast, ns);
  return { nomes: ns, uns: t.flatMap((v, i) => (v ? [i] : [])), dcs: [] };
}

/** Confere uma expressão contra a função: devolve a primeira combinação errada (ou null se bate). */
export function diferencaDaFuncao(ast: Ast, f: Funcao): { mintermo: number; esperado: 0 | 1; obtido: 0 | 1 } | null {
  const sobra = [...variaveisDe(ast)].filter((v) => !f.nomes.includes(v));
  if (sobra.length) throw new Error(`a variável ${sobra[0]} não é uma entrada (use ${f.nomes.join(', ')})`);
  const t = tabelaDe(ast, f.nomes);
  for (let m = 0; m < t.length; m++) {
    if (f.dcs.includes(m)) continue;
    const esperado = f.uns.includes(m) ? 1 : 0;
    if (t[m] !== esperado) return { mintermo: m, esperado, obtido: t[m]! };
  }
  return null;
}

/** Tabela-verdade em texto de linhas "F = expressão" (o "runner" da linguagem digital). */
export function tabelaDeExpressoes(codigo: string): string {
  const funcoes: [string, Ast][] = [];
  codigo.split('\n').forEach((bruta, i) => {
    const l = bruta.replace(/#.*$/, '').trim();
    if (!l) return;
    const m = /^([A-Za-z]\w*)\s*=\s*(.+)$/.exec(l);
    if (!m) throw new SyntaxError(`linha ${i + 1}: use "F = expressão"`);
    try { funcoes.push([m[1]!, lerExpressao(m[2]!)]); } catch (e) { throw new SyntaxError(`linha ${i + 1}: ${e instanceof Error ? e.message : e}`); }
  });
  if (!funcoes.length) throw new SyntaxError('escreva pelo menos uma linha "F = expressão"');
  const nomes = [...new Set(funcoes.flatMap(([, a]) => [...variaveisDe(a)]))].sort();
  if (nomes.length > 5) throw new SyntaxError('no máximo 5 variáveis');
  const tabelas = funcoes.map(([, a]) => tabelaDe(a, nomes));
  const cab = [...nomes, '|', ...funcoes.map(([f]) => f)];
  const larg = cab.map((c) => Math.max(1, c.length));
  const linha = (cel: string[]) => cel.map((c, i) => c.padStart(larg[i]!)).join(' ').trimEnd();
  return [linha(cab), ...Array.from({ length: 1 << nomes.length }, (_, m) =>
    linha([...nomes.map((_, i) => String((m >> (nomes.length - 1 - i)) & 1)), '|', ...tabelas.map((t) => String(t[m]))]))].join('\n') + '\n';
}
