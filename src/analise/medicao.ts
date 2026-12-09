// Algoritmos instrumentados para a medição empírica (bloco ":::medicao"): cada um ordena/busca de verdade
// e conta as comparações, para comparar o tempo medido e a contagem com a curva teórica.

export type Curva = 'logn' | 'n' | 'nlogn' | 'n2';

export interface AlgoritmoMedido {
  id: string;
  nome: string;
  curva: Curva;
  /** Maior n que vale a pena medir no navegador sem travar a página. */
  nMax: number;
  /** Roda sobre v (pode alterar v) e devolve o número de comparações. */
  rodar(v: number[]): number;
}

export const CURVA: Record<Curva, { rotulo: string; f: (n: number) => number }> = {
  logn: { rotulo: 'log n', f: (n) => Math.log2(Math.max(2, n)) },
  n: { rotulo: 'n', f: (n) => n },
  nlogn: { rotulo: 'n log n', f: (n) => n * Math.log2(Math.max(2, n)) },
  n2: { rotulo: 'n²', f: (n) => n * n },
};

function bubble(v: number[]): number {
  let c = 0;
  for (let i = 0; i < v.length - 1; i++) {
    let trocou = false;
    for (let j = 0; j < v.length - 1 - i; j++) {
      c++;
      if (v[j]! > v[j + 1]!) { const t = v[j]!; v[j] = v[j + 1]!; v[j + 1] = t; trocou = true; }
    }
    if (!trocou) break;
  }
  return c;
}

function selection(v: number[]): number {
  let c = 0;
  for (let i = 0; i < v.length - 1; i++) {
    let m = i;
    for (let j = i + 1; j < v.length; j++) { c++; if (v[j]! < v[m]!) m = j; }
    const t = v[i]!; v[i] = v[m]!; v[m] = t;
  }
  return c;
}

function insertion(v: number[]): number {
  let c = 0;
  for (let i = 1; i < v.length; i++) {
    const x = v[i]!;
    let j = i - 1;
    while (j >= 0) { c++; if (v[j]! <= x) break; v[j + 1] = v[j]!; j--; }
    v[j + 1] = x;
  }
  return c;
}

function merge(v: number[]): number {
  const aux = new Array<number>(v.length);
  let c = 0;
  const ordena = (ini: number, fim: number) => {
    if (ini >= fim) return;
    const meio = (ini + fim) >> 1;
    ordena(ini, meio);
    ordena(meio + 1, fim);
    let i = ini, j = meio + 1, k = ini;
    while (i <= meio && j <= fim) { c++; aux[k++] = v[i]! <= v[j]! ? v[i++]! : v[j++]!; }
    while (i <= meio) aux[k++] = v[i++]!;
    while (j <= fim) aux[k++] = v[j++]!;
    for (k = ini; k <= fim; k++) v[k] = aux[k]!;
  };
  ordena(0, v.length - 1);
  return c;
}

function quick(v: number[]): number {
  let c = 0;
  const ordena = (ini: number, fim: number) => {
    while (ini < fim) {
      const m = (ini + fim) >> 1;
      let t = v[m]!; v[m] = v[fim]!; v[fim] = t;
      const p = v[fim]!;
      let i = ini;
      for (let j = ini; j < fim; j++) { c++; if (v[j]! < p) { t = v[i]!; v[i] = v[j]!; v[j] = t; i++; } }
      t = v[i]!; v[i] = v[fim]!; v[fim] = t;
      // Recursão no lado menor: a pilha fica O(log n).
      if (i - ini < fim - i) { ordena(ini, i - 1); ini = i + 1; } else { ordena(i + 1, fim); fim = i - 1; }
    }
  };
  ordena(0, v.length - 1);
  return c;
}

function heap(v: number[]): number {
  let c = 0;
  const desce = (n: number, i: number) => {
    for (;;) {
      let m = i;
      const e = 2 * i + 1, d = e + 1;
      if (e < n) { c++; if (v[e]! > v[m]!) m = e; }
      if (d < n) { c++; if (v[d]! > v[m]!) m = d; }
      if (m === i) return;
      const t = v[i]!; v[i] = v[m]!; v[m] = t;
      i = m;
    }
  };
  for (let i = (v.length >> 1) - 1; i >= 0; i--) desce(v.length, i);
  for (let f = v.length - 1; f > 0; f--) { const t = v[0]!; v[0] = v[f]!; v[f] = t; desce(f, 0); }
  return c;
}

/** Busca linear do pior caso (valor que não está no vetor). */
function buscaLinear(v: number[]): number {
  let c = 0;
  for (let i = 0; i < v.length; i++) { c++; if (v[i] === -1) break; }
  return c;
}

/** Busca binária do pior caso (valor maior que todos), sobre o vetor ordenado. */
function buscaBinaria(v: number[]): number {
  v.sort((a, b) => a - b);
  let c = 0, ini = 0, fim = v.length - 1;
  const x = Number.MAX_SAFE_INTEGER;
  while (ini <= fim) { const m = (ini + fim) >> 1; c++; if (v[m]! < x) ini = m + 1; else fim = m - 1; }
  return c;
}

export const ALGORITMOS_MEDIDOS: AlgoritmoMedido[] = [
  { id: 'busca-linear', nome: 'Busca linear (pior caso)', curva: 'n', nMax: 200000, rodar: buscaLinear },
  { id: 'busca-binaria', nome: 'Busca binária (pior caso, sem contar a ordenação)', curva: 'logn', nMax: 200000, rodar: buscaBinaria },
  { id: 'bubble', nome: 'Bubble sort', curva: 'n2', nMax: 4000, rodar: bubble },
  { id: 'selection', nome: 'Selection sort', curva: 'n2', nMax: 4000, rodar: selection },
  { id: 'insertion', nome: 'Insertion sort', curva: 'n2', nMax: 4000, rodar: insertion },
  { id: 'merge', nome: 'Merge sort', curva: 'nlogn', nMax: 64000, rodar: merge },
  { id: 'quick', nome: 'Quicksort (pivô do meio)', curva: 'nlogn', nMax: 64000, rodar: quick },
  { id: 'heap', nome: 'Heap sort', curva: 'nlogn', nMax: 64000, rodar: heap },
];
export const ALGORITMO_MEDIDO = new Map(ALGORITMOS_MEDIDOS.map((a) => [a.id, a]));

/** c que melhor ajusta y ≈ c·f(n) (mínimos quadrados pela origem). */
export function ajustarConstante(pontos: [number, number][], f: (n: number) => number): number {
  let num = 0, den = 0;
  for (const [n, y] of pontos) { const x = f(n); num += x * y; den += x * x; }
  return den ? num / den : 0;
}

/** Valores de n igualmente espaçados até nMax (oito pontos, múltiplos "redondos"). */
export function tamanhos(nMax: number, quantos = 8): number[] {
  const passo = nMax / quantos;
  return Array.from({ length: quantos }, (_, k) => Math.round(passo * (k + 1)));
}

/** Vetor aleatório com semente (as medições repetem a mesma entrada). */
export function vetorAleatorio(n: number, semente: number): number[] {
  let s = semente >>> 0;
  const v = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    v[i] = s % 1000000;
  }
  return v;
}
