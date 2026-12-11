// Código de cores dos resistores (4 e 5 faixas) e a série comercial E12. Puro e testado.

export const CORES = ['preto', 'marrom', 'vermelho', 'laranja', 'amarelo', 'verde', 'azul', 'violeta', 'cinza', 'branco'] as const;
export const COR_CSS: Record<string, string> = {
  preto: '#111', marrom: '#7b3f12', vermelho: '#d62020', laranja: '#f07a10', amarelo: '#f2d21b', verde: '#1f9a3a',
  azul: '#2160d6', violeta: '#8a3fc9', cinza: '#8c8c8c', branco: '#f6f6f6', ouro: '#c9a227', prata: '#b8bcc2',
};
const MULT_EXTRA: Record<string, number> = { ouro: -1, prata: -2 };
export const TOLERANCIAS: Record<string, number> = {
  marrom: 1, vermelho: 2, verde: 0.5, azul: 0.25, violeta: 0.1, cinza: 0.05, ouro: 5, prata: 10,
};
const SINONIMOS: Record<string, string> = { dourado: 'ouro', roxo: 'violeta', prateado: 'prata', cinzento: 'cinza' };

const norm = (c: string) => {
  const l = c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  return SINONIMOS[l] ?? l;
};

/** Valor (Ω) e tolerância (%) das faixas: 3 (sem tolerância = 20%), 4 ou 5 faixas. */
export function valorDasCores(faixas: string[]): { ohms: number; tolerancia: number } {
  const f = faixas.map(norm).filter(Boolean);
  if (f.length < 3 || f.length > 5) throw new Error('um resistor tem de 3 a 5 faixas');
  const digitos = f.length === 5 ? 3 : 2;
  const algs = f.slice(0, digitos).map((c) => {
    const d = CORES.indexOf(c as never);
    if (d < 0) throw new Error(`"${c}" não é cor de algarismo`);
    return d;
  });
  const m = f[digitos]!;
  const exp = CORES.includes(m as never) ? CORES.indexOf(m as never) : MULT_EXTRA[m];
  if (exp === undefined) throw new Error(`"${m}" não é cor de multiplicador`);
  const tol = f[digitos + 1];
  const tolerancia = tol === undefined ? 20 : TOLERANCIAS[tol];
  if (tolerancia === undefined) throw new Error(`"${tol}" não é cor de tolerância`);
  const base = algs.reduce((a, d) => a * 10 + d, 0);
  return { ohms: Number((base * 10 ** exp).toPrecision(6)), tolerancia };
}

/** As faixas de um valor (2 algarismos significativos em 4 faixas, 3 em 5). */
export function coresDoValor(ohms: number, faixas: 4 | 5 = 4, tolerancia = faixas === 4 ? 5 : 1): string[] {
  const digitos = faixas === 5 ? 3 : 2;
  if (!(ohms > 0)) throw new Error('o valor precisa ser maior que zero');
  let exp = Math.floor(Math.log10(ohms)) - (digitos - 1);
  let base = Math.round(ohms / 10 ** exp);
  if (base >= 10 ** digitos) { base /= 10; exp++; }
  if (Math.abs(base * 10 ** exp - ohms) > ohms * 1e-9) throw new Error(`${ohms} Ω não cabe em ${digitos} algarismos`);
  if (exp < -2 || exp > 9) throw new Error('fora da faixa do código de cores');
  const algs = String(base).padStart(digitos, '0').split('').map((d) => CORES[Number(d)]!);
  const mult = exp >= 0 ? CORES[exp]! : exp === -1 ? 'ouro' : 'prata';
  const tol = Object.entries(TOLERANCIAS).find(([, v]) => v === tolerancia)?.[0];
  if (!tol) throw new Error(`não há cor para ${tolerancia}%`);
  return [...algs, mult, tol];
}

/** Série E12 (10% de tolerância): os valores comerciais mais comuns. */
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];

/** O menor valor da E12 que é maior ou igual a r (para o resistor do LED: corrente um pouco abaixo da pedida). */
export function comercialAcima(r: number): number {
  if (!(r > 0)) return 0;
  const dec = 10 ** Math.floor(Math.log10(r));
  for (const m of [...E12, 10]) {
    const v = Number((m * dec).toPrecision(3));
    if (v >= r * (1 - 1e-9)) return v;
  }
  return 10 * dec;
}
