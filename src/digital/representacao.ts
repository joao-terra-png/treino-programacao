// Representação de dados (conversores da teoria): inteiros em várias bases e larguras, complemento de dois,
// IEEE 754 de precisão simples e bytes (UTF-8, endianness). Funções puras, testadas.

/** "42", "-5", "0x2A", "0b101010", "0o52" → número (ou null). */
export function lerInteiro(s: string): number | null {
  const t = s.trim().replace(/_/g, '').toLowerCase();
  const neg = t.startsWith('-');
  const c = neg ? t.slice(1) : t;
  let v: number;
  if (/^0x[0-9a-f]+$/.test(c)) v = parseInt(c.slice(2), 16);
  else if (/^0b[01]+$/.test(c)) v = parseInt(c.slice(2), 2);
  else if (/^0o[0-7]+$/.test(c)) v = parseInt(c.slice(2), 8);
  else if (/^\d+$/.test(c)) v = parseInt(c, 10);
  else return null;
  return neg ? -v : v;
}

/** Os n bits de baixo de v (como número sem sinal; n até 32). */
export const semSinal = (v: number, n: number) => (n === 32 ? v >>> 0 : ((v % 2 ** n) + 2 ** n) % 2 ** n);
/** Os mesmos n bits lidos em complemento de dois. */
export const comSinal = (v: number, n: number) => { const u = semSinal(v, n); return u >= 2 ** (n - 1) ? u - 2 ** n : u; };
/** Cabe em n bits? (sem sinal ou em complemento de dois) */
export const cabe = (v: number, n: number) => v >= -(2 ** (n - 1)) && v < 2 ** n;

export function binario(v: number, n: number): string {
  return semSinal(v, n).toString(2).padStart(n, '0').replace(/(.{4})(?=.)/g, '$1 ');
}

export type TipoFloat = 'normal' | 'subnormal' | 'zero' | 'infinito' | 'NaN';

export interface Float32 {
  palavra: number;
  sinal: 0 | 1;
  /** Expoente guardado (0–255) e o real (com o viés de 127 descontado). */
  expoente: number;
  expoenteReal: number;
  fracao: number;
  tipo: TipoFloat;
  /** O valor que de fato fica guardado (o arredondado). */
  valor: number;
}

export function float32DaPalavra(palavra: number): Float32 {
  const dv = new DataView(new ArrayBuffer(4));
  dv.setUint32(0, palavra >>> 0);
  const valor = dv.getFloat32(0);
  const sinal = (palavra >>> 31) as 0 | 1;
  const expoente = (palavra >>> 23) & 0xff;
  const fracao = palavra & 0x7fffff;
  const tipo: TipoFloat = expoente === 255 ? (fracao ? 'NaN' : 'infinito') : expoente === 0 ? (fracao ? 'subnormal' : 'zero') : 'normal';
  return { palavra: palavra >>> 0, sinal, expoente, expoenteReal: tipo === 'subnormal' ? -126 : expoente - 127, fracao, tipo, valor };
}

export function float32(x: number): Float32 {
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, x);
  return float32DaPalavra(dv.getUint32(0));
}

/** "1.0100…" (normal) ou "0.0100…" (subnormal): a mantissa com o 1 implícito, sem os zeros do fim. */
export function mantissa(f: Float32): string {
  const bits = f.fracao.toString(2).padStart(23, '0').replace(/0+$/, '') || '0';
  return `${f.tipo === 'normal' ? 1 : 0},${bits}`;
}

export interface CaractereUtf8 { caractere: string; codigo: number; bytes: number[] }

export function utf8(texto: string): CaractereUtf8[] {
  const enc = new TextEncoder();
  return [...texto].map((caractere) => ({ caractere, codigo: caractere.codePointAt(0)!, bytes: [...enc.encode(caractere)] }));
}

/** Os 4 bytes de uma palavra na ordem em que ficam na memória (endereço crescente). */
export function bytesNaMemoria(v: number, ordem: 'little' | 'big'): number[] {
  const b = [0, 1, 2, 3].map((k) => (v >>> (8 * k)) & 0xff);
  return ordem === 'little' ? b : b.reverse();
}

export const hex2 = (b: number) => b.toString(16).padStart(2, '0');
