// Desempenho: tempo de CPU, CPI médio de um conjunto de classes de instruções e a Lei de Amdahl. Puro e testado.

/** Tempo de CPU em segundos = instruções × CPI / frequência (Hz). */
export function tempoCpu(instrucoes: number, cpi: number, frequenciaHz: number): number {
  return (instrucoes * cpi) / frequenciaHz;
}

export interface ClasseMix { nome: string; /** Fração das instruções (0 a 1) ou quantidade. */ peso: number; cpi: number }

/** CPI médio ponderado: Σ peso × CPI / Σ peso (os pesos podem ser frações ou contagens). */
export function cpiMedio(mix: ClasseMix[]): number {
  const total = mix.reduce((s, c) => s + c.peso, 0);
  return total ? mix.reduce((s, c) => s + c.peso * c.cpi, 0) / total : 0;
}

/** Lei de Amdahl: aceleração total quando a fração f do tempo fica s vezes mais rápida. */
export function amdahl(f: number, s: number): number {
  return 1 / (1 - f + f / s);
}

/** Limite da Lei de Amdahl (s → ∞): 1 / (1 − f). */
export function limiteAmdahl(f: number): number {
  return f >= 1 ? Infinity : 1 / (1 - f);
}

/**
 * "alu 50% 1, load 20% 5, store 10% 4, desvio 20% 3" (ou com contagens no lugar das porcentagens) → classes.
 * Devolve a mensagem de erro se alguma parte não fizer sentido.
 */
export function lerMix(texto: string): ClasseMix[] | string {
  const mix: ClasseMix[] = [];
  for (const parte of texto.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const m = /^(\S+)\s+(\d+(?:[.,]\d+)?)(%?)\s+(\d+(?:[.,]\d+)?)$/.exec(parte);
    if (!m) return `"${parte}" não está no formato "nome 40% 2" (classe, quanto aparece, CPI)`;
    const num = (x: string) => Number(x.replace(',', '.'));
    mix.push({ nome: m[1]!, peso: m[3] ? num(m[2]!) / 100 : num(m[2]!), cpi: num(m[4]!) });
  }
  return mix.length ? mix : 'diga pelo menos uma classe';
}

/** Número com até `casas` casas, sem zeros sobrando, com vírgula (pt-BR). */
export function numeroBr(n: number, casas = 3): string {
  if (!Number.isFinite(n)) return '∞';
  return n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
}

/** Tempo legível: 1,5 s, 230 ms, 4,2 µs, 800 ns, 350 ps. */
export function tempoLegivel(segundos: number): string {
  const escalas: [number, string][] = [[1, 's'], [1e-3, 'ms'], [1e-6, 'µs'], [1e-9, 'ns'], [1e-12, 'ps']];
  for (const [f, u] of escalas) if (Math.abs(segundos) >= f) return `${numeroBr(segundos / f)} ${u}`;
  return `${numeroBr(segundos / 1e-12)} ps`;
}
