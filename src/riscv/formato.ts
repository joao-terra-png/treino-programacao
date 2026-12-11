// Formatos das instruções RV32I (R, I, S, B, U, J): campos de cada palavra, para o decodificador interativo.
import { ABI } from './cpu.ts';

export type Formato = 'R' | 'I' | 'S' | 'B' | 'U' | 'J';

export interface Campo {
  nome: string;
  /** Bits [hi:lo] da palavra. */
  hi: number;
  lo: number;
  valor: number;
  /** O que o campo significa ("a0", "funct3 = 0 (add/sub)", "parte do imediato"). */
  sentido: string;
  /** Classe de cor no desenho. */
  tipo: 'op' | 'reg' | 'funct' | 'imm';
}

export const FORMATO_DO_OPCODE: Record<number, Formato> = {
  0x33: 'R', 0x13: 'I', 0x03: 'I', 0x67: 'I', 0x73: 'I', 0x0f: 'I', 0x23: 'S', 0x63: 'B', 0x37: 'U', 0x17: 'U', 0x6f: 'J',
};

const NOME_OPCODE: Record<number, string> = {
  0x33: 'operação entre registradores', 0x13: 'operação com imediato', 0x03: 'load (lê da memória)', 0x67: 'jalr',
  0x73: 'sistema (ecall/ebreak)', 0x0f: 'fence', 0x23: 'store (escreve na memória)', 0x63: 'desvio condicional',
  0x37: 'lui', 0x17: 'auipc', 0x6f: 'jal',
};

const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);
const bits = (w: number, hi: number, lo: number) => (w >>> lo) & ((1 << (hi - lo + 1)) - 1);

/** O imediato já montado (com sinal), como a CPU usa. */
export function imediato(w: number, f: Formato): number | null {
  switch (f) {
    case 'I': return sx(w >>> 20, 12);
    case 'S': return sx(((w >>> 25) << 5) | bits(w, 11, 7), 12);
    case 'B': return sx((bits(w, 31, 31) << 12) | (bits(w, 7, 7) << 11) | (bits(w, 30, 25) << 5) | (bits(w, 11, 8) << 1), 13);
    case 'U': return (w & 0xfffff000) | 0;
    case 'J': return sx((bits(w, 31, 31) << 20) | (bits(w, 19, 12) << 12) | (bits(w, 20, 20) << 11) | (bits(w, 30, 21) << 1), 21);
    default: return null;
  }
}

export function campos(w: number): { formato: Formato | null; campos: Campo[] } {
  w >>>= 0;
  const op = bits(w, 6, 0);
  const formato = FORMATO_DO_OPCODE[op] ?? null;
  const reg = (nome: string, hi: number, lo: number): Campo => ({ nome, hi, lo, valor: bits(w, hi, lo), sentido: `${ABI[bits(w, hi, lo)]} (x${bits(w, hi, lo)})`, tipo: 'reg' });
  const funct = (nome: string, hi: number, lo: number): Campo => ({ nome, hi, lo, valor: bits(w, hi, lo), sentido: 'escolhe a operação', tipo: 'funct' });
  const imm = (nome: string, hi: number, lo: number): Campo => ({ nome, hi, lo, valor: bits(w, hi, lo), sentido: 'parte do imediato', tipo: 'imm' });
  const opcode: Campo = { nome: 'opcode', hi: 6, lo: 0, valor: op, sentido: NOME_OPCODE[op] ?? 'desconhecido', tipo: 'op' };
  switch (formato) {
    case 'R': return { formato, campos: [funct('funct7', 31, 25), reg('rs2', 24, 20), reg('rs1', 19, 15), funct('funct3', 14, 12), reg('rd', 11, 7), opcode] };
    case 'I': return { formato, campos: [imm('imm[11:0]', 31, 20), reg('rs1', 19, 15), funct('funct3', 14, 12), reg('rd', 11, 7), opcode] };
    case 'S': return { formato, campos: [imm('imm[11:5]', 31, 25), reg('rs2', 24, 20), reg('rs1', 19, 15), funct('funct3', 14, 12), imm('imm[4:0]', 11, 7), opcode] };
    case 'B': return { formato, campos: [imm('imm[12|10:5]', 31, 25), reg('rs2', 24, 20), reg('rs1', 19, 15), funct('funct3', 14, 12), imm('imm[4:1|11]', 11, 7), opcode] };
    case 'U': return { formato, campos: [imm('imm[31:12]', 31, 12), reg('rd', 11, 7), opcode] };
    case 'J': return { formato, campos: [imm('imm[20|10:1|11|19:12]', 31, 12), reg('rd', 11, 7), opcode] };
    default: return { formato: null, campos: [{ nome: '?', hi: 31, lo: 7, valor: bits(w, 31, 7), sentido: '', tipo: 'imm' }, opcode] };
  }
}

/** "0x00a50533", "00a50533" (8 dígitos hexa) ou 32 bits em binário → palavra; senão null (é uma instrução para montar). */
export function lerPalavra(t: string): number | null {
  const s = t.trim().replace(/[_\s]/g, '');
  if (/^0x[0-9a-f]{1,8}$/i.test(s)) return parseInt(s.slice(2), 16) >>> 0;
  if (/^(0b)?[01]{32}$/i.test(s)) return parseInt(s.replace(/^0b/i, ''), 2) >>> 0;
  if (/^[0-9a-f]{8}$/i.test(s)) return parseInt(s, 16) >>> 0;
  return null;
}
