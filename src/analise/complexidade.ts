// Funções de crescimento (gráfico de complexidade) e o Teorema Mestre explicado passo a passo.
// Sem dependências: usado pelos blocos da teoria, pelos testes e pelo validador.

export interface FuncaoCrescimento {
  id: string;
  rotulo: string;
  f(n: number): number;
}

export const FUNCOES: FuncaoCrescimento[] = [
  { id: '1', rotulo: 'O(1)', f: () => 1 },
  { id: 'logn', rotulo: 'O(log n)', f: (n) => Math.log2(Math.max(1, n)) },
  { id: 'n', rotulo: 'O(n)', f: (n) => n },
  { id: 'nlogn', rotulo: 'O(n log n)', f: (n) => n * Math.log2(Math.max(1, n)) },
  { id: 'n2', rotulo: 'O(n²)', f: (n) => n * n },
  { id: 'n3', rotulo: 'O(n³)', f: (n) => n * n * n },
  { id: '2n', rotulo: 'O(2ⁿ)', f: (n) => 2 ** n },
  { id: 'nfat', rotulo: 'O(n!)', f: (n) => { let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; } },
];
export const FUNCAO = new Map(FUNCOES.map((f) => [f.id, f]));
/** As que o gráfico mostra se o bloco não escolher (as seis da especificação). */
export const FUNCOES_PADRAO = ['1', 'logn', 'n', 'nlogn', 'n2', '2n'];

/** "1,5 ms", "3 h", "2,1 mil anos"… para t em segundos. */
export function formatarDuracao(t: number): string {
  const fmt = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: x < 10 ? 1 : 0 });
  if (!Number.isFinite(t)) return 'mais que a idade do universo';
  if (t < 1e-6) return `${fmt(t * 1e9)} ns`;
  if (t < 1e-3) return `${fmt(t * 1e6)} µs`;
  if (t < 1) return `${fmt(t * 1e3)} ms`;
  if (t < 60) return `${fmt(t)} s`;
  if (t < 3600) return `${fmt(t / 60)} min`;
  if (t < 86400) return `${fmt(t / 3600)} h`;
  if (t < 86400 * 365) return `${fmt(t / 86400)} dias`;
  const anos = t / (86400 * 365);
  if (anos > 1.4e10) return 'mais que a idade do universo';
  if (anos >= 1e9) return `${fmt(anos / 1e9)} bilhões de anos`;
  if (anos >= 1e6) return `${fmt(anos / 1e6)} milhões de anos`;
  if (anos >= 1e3) return `${fmt(anos / 1e3)} mil anos`;
  return `${fmt(anos)} anos`;
}

// ---------------------------------------------------------------- Teorema Mestre

export interface ResultadoMestre {
  /** log_b(a), o expoente que compara a recursão com o trabalho fora dela. */
  c: number;
  caso: 1 | 2 | 3;
  /** Resultado em texto, ex.: "Θ(n log n)". */
  resultado: string;
  /** Explicação passo a passo (Markdown simples). */
  passos: string[];
}

const numero = (x: number) => (Number.isInteger(x) ? String(x) : x.toLocaleString('pt-BR', { maximumFractionDigits: 2 }));

/** n^e em texto ("n", "n²", "n^1,58", "1"). */
export function potencia(e: number): string {
  if (Math.abs(e) < 1e-9) return '1';
  if (Math.abs(e - 1) < 1e-9) return 'n';
  const sup: Record<string, string> = { 2: '²', 3: '³', 4: '⁴', 5: '⁵' };
  if (Number.isInteger(e) && sup[e]) return `n${sup[e]}`;
  return `n^${numero(Number(e.toFixed(2)))}`;
}

/** T(n) = a·T(n/b) + Θ(n^k), com a ≥ 1, b > 1 e k ≥ 0. */
export function teoremaMestre(a: number, b: number, k: number): ResultadoMestre {
  if (!(a >= 1) || !(b > 1) || !(k >= 0)) throw new Error('o Teorema Mestre pede a ≥ 1, b > 1 e k ≥ 0');
  const c = Math.log(a) / Math.log(b);
  const iguais = Math.abs(c - k) < 1e-9;
  const passos = [
    `A recorrência é T(n) = ${numero(a)}·T(n/${numero(b)}) + Θ(${potencia(k)}): ${numero(a)} ${a === 1 ? 'subproblema' : 'subproblemas'} de tamanho n/${numero(b)} e ${potencia(k)} de trabalho fora da recursão.`,
    `Calcule c = log_b(a) = log_${numero(b)}(${numero(a)}) = ${numero(Number(c.toFixed(4)))}. As folhas da árvore de recursão são a^(log_b n) = ${potencia(c)}.`,
  ];
  if (iguais) {
    passos.push(`k = ${numero(k)} é igual a c: cada nível da árvore custa o mesmo (${potencia(k)}), e há log n níveis.`);
    passos.push(`**Caso 2**: T(n) = Θ(${potencia(k) === '1' ? 'log n' : `${potencia(k)} log n`}).`);
    return { c, caso: 2, resultado: `Θ(${potencia(k) === '1' ? 'log n' : `${potencia(k)} log n`})`, passos };
  }
  if (k < c) {
    passos.push(`k = ${numero(k)} é menor que c: o custo cresce a cada nível, e as folhas dominam.`);
    passos.push(`**Caso 1**: T(n) = Θ(${potencia(c)}).`);
    return { c, caso: 1, resultado: `Θ(${potencia(c)})`, passos };
  }
  passos.push(`k = ${numero(k)} é maior que c: o custo cai a cada nível (razão a/b^k = ${numero(Number((a / b ** k).toFixed(3)))} < 1), e a raiz domina. Para f(n) = n^k a condição de regularidade vale sempre.`);
  passos.push(`**Caso 3**: T(n) = Θ(${potencia(k)}).`);
  return { c, caso: 3, resultado: `Θ(${potencia(k)})`, passos };
}

/** Níveis da árvore de recursão: quantos nós, tamanho de cada um e custo do nível (para n dado). */
export function niveisRecursao(a: number, b: number, k: number, n: number): { nivel: number; nos: number; tamanho: number; custo: number }[] {
  const r: { nivel: number; nos: number; tamanho: number; custo: number }[] = [];
  for (let i = 0; ; i++) {
    const tamanho = n / b ** i;
    if (tamanho < 1 || i > 40) break;
    const nos = a ** i;
    r.push({ nivel: i, nos, tamanho, custo: nos * tamanho ** k });
  }
  return r;
}
