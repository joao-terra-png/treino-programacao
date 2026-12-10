// Diff por linhas (LCS) no formato unificado do `git diff`, com 3 linhas de contexto.
// Os arquivos do terminal são pequenos: a tabela O(n·m) cabe folgada.

export type Op = { tipo: ' ' | '-' | '+'; texto: string };

const linhasDe = (s: string) => (s === '' ? [] : s.replace(/\n$/, '').split('\n'));

export function diffLinhas(a: string, b: string): Op[] {
  const x = linhasDe(a), y = linhasDe(b);
  const n = x.length, m = y.length;
  // lcs[i][j] = maior subsequência comum de x[i..] e y[j..]
  const lcs = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) lcs[i]![j] = x[i] === y[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  }
  const ops: Op[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { ops.push({ tipo: ' ', texto: x[i]! }); i++; j++; }
    // Remoções antes das inserções, como no git.
    else if (i < n && (j >= m || lcs[i + 1]![j]! >= lcs[i]![j + 1]!)) ops.push({ tipo: '-', texto: x[i++]! });
    else ops.push({ tipo: '+', texto: y[j++]! });
  }
  return ops;
}

/** Trechos "@@ -a,b +c,d @@" com as linhas; vazio se os textos são iguais. */
export function trechos(a: string, b: string, contexto = 3): string[] {
  const ops = diffLinhas(a, b);
  const mudou = ops.map((o) => o.tipo !== ' ');
  if (!mudou.some(Boolean)) return [];
  const saida: string[] = [];
  let k = 0;
  while (k < ops.length) {
    if (!mudou[k]) { k++; continue; }
    // Junta mudanças separadas por até 2·contexto linhas iguais num só trecho.
    const ini = Math.max(0, k - contexto);
    let fim = k;
    while (fim < ops.length) {
      let prox = fim + 1;
      while (prox < ops.length && !mudou[prox]) prox++;
      if (prox < ops.length && prox - fim - 1 <= 2 * contexto) fim = prox; else break;
    }
    const ate = Math.min(ops.length, fim + contexto + 1);
    const antes = ops.slice(0, ini);
    const la = antes.filter((o) => o.tipo !== '+').length, lb = antes.filter((o) => o.tipo !== '-').length;
    const parte = ops.slice(ini, ate);
    const na = parte.filter((o) => o.tipo !== '+').length, nb = parte.filter((o) => o.tipo !== '-').length;
    const faixa = (ini: number, n: number) => `${n ? ini + 1 : ini}${n === 1 ? '' : `,${n}`}`;
    saida.push(`@@ -${faixa(la, na)} +${faixa(lb, nb)} @@`);
    for (const o of parte) saida.push(`${o.tipo}${o.texto}`);
    k = ate;
  }
  return saida;
}
