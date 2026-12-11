// Datapath monociclo do RV32I (o do Harris & Harris, que os labs seguem, estendido com lui, auipc, jalr e os outros
// desvios): os sinais de controle de cada instrução, os fios usados e o valor em cada fio. Os valores saem só da
// palavra e dos registradores, e os testes conferem que o resultado e o próximo PC batem com a CPU do site.
import { extensaoM } from '../riscv/cpu.ts';

export type Fio =
  | 'pc' | 'pc4' | 'instr' | 'rs1' | 'rs2' | 'rd' | 'imm' | 'rd1' | 'rd2' | 'srcb' | 'alu' | 'cond' | 'memdados' | 'wd'
  | 'pcalvo' | 'resultado' | 'pcprox';

export type FonteResultado = 'ULA' | 'Memória' | 'PC+4' | 'Imediato' | 'PC+imm' | '—';
export type FontePC = 'PC+4' | 'PC+imm' | 'ULA';

export interface Sinais {
  RegWrite: 0 | 1;
  ImmSrc: 'I' | 'S' | 'B' | 'U' | 'J' | '—';
  ALUSrc: 0 | 1 | '—';
  ALUControl: string;
  MemWrite: 0 | 1;
  ResultSrc: FonteResultado;
  Branch: 0 | 1;
  Jump: 0 | 1;
  PCSrc: FontePC;
}

/** Bits de cada sinal de vários bits, como no Harris & Harris (estendidos com U e PC+imm). */
export const BITS_IMMSRC: Record<Sinais['ImmSrc'], string> = { I: '000', S: '001', B: '010', J: '011', U: '100', '—': 'xxx' };
export const BITS_RESULTSRC: Record<FonteResultado, string> = { ULA: '000', Memória: '001', 'PC+4': '010', Imediato: '011', 'PC+imm': '100', '—': 'xxx' };
export const BITS_PCSRC: Record<FontePC, string> = { 'PC+4': '00', 'PC+imm': '01', ULA: '10' };

export const NOMES_SINAIS = ['RegWrite', 'ImmSrc', 'ALUSrc', 'ALUControl', 'MemWrite', 'ResultSrc', 'Branch', 'Jump', 'PCSrc'] as const;

export const EXPLICA_SINAL: Record<(typeof NOMES_SINAIS)[number], string> = {
  RegWrite: 'escreve o resultado no registrador rd',
  ImmSrc: 'qual formato de imediato o gerador de imediatos monta',
  ALUSrc: 'segundo operando da ULA: 0 = rs2, 1 = imediato',
  ALUControl: 'a operação que a ULA faz',
  MemWrite: 'escreve na memória de dados (store)',
  ResultSrc: 'o que volta para o banco de registradores',
  Branch: 'é um desvio condicional',
  Jump: 'é um salto (jal/jalr)',
  PCSrc: 'de onde vem o próximo PC',
};

export interface Valores {
  pc: number; pc4: number; instr: number;
  rs1: number; rs2: number; rd: number;
  imm: number | null;
  rd1: number; rd2: number;
  srcb: number | null;
  alu: number | null;
  /** Desvios: a condição deu verdadeiro. */
  cond: boolean | null;
  memdados: number | null;
  /** Endereço do load/store. */
  endereco: number | null;
  pcalvo: number | null;
  resultado: number | null;
  pcprox: number;
}

export interface Datapath {
  /** Nome da instrução ("lw", "add"…) e o tipo ("load", "R"…). */
  nome: string;
  formato: string;
  sinais: Sinais;
  ativos: Fio[];
  valores: Valores;
  /** Uma frase sobre o caminho da instrução. */
  resumo: string;
  invalida?: string;
}

const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);

export function imediato(w: number, tipo: Sinais['ImmSrc']): number | null {
  switch (tipo) {
    case 'I': return sx(w >>> 20, 12);
    case 'S': return sx(((w >>> 25) << 5) | ((w >>> 7) & 31), 12);
    case 'B': return sx((((w >>> 31) & 1) << 12) | (((w >>> 7) & 1) << 11) | (((w >>> 25) & 63) << 5) | (((w >>> 8) & 15) << 1), 13);
    case 'J': return sx((((w >>> 31) & 1) << 20) | (((w >>> 12) & 255) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 1023) << 1), 21);
    case 'U': return (w & 0xfffff000) | 0;
    default: return null;
  }
}

const OPS = ['add', 'sll', 'slt', 'sltu', 'xor', 'srl', 'or', 'and'];
const NOMES_M = ['mul', 'mulh', 'mulhsu', 'mulhu', 'div', 'divu', 'rem', 'remu'];
const DESVIOS: Record<number, string> = { 0: 'beq', 1: 'bne', 4: 'blt', 5: 'bge', 6: 'bltu', 7: 'bgeu' };
const LOADS: Record<number, [string, 1 | 2 | 4, boolean]> = { 0: ['lb', 1, true], 1: ['lh', 2, true], 2: ['lw', 4, true], 4: ['lbu', 1, false], 5: ['lhu', 2, false] };
const STORES = ['sb', 'sh', 'sw'];

/** A operação da ULA aplicada a a e b (mesmas regras da CPU). */
export function ula(op: string, a: number, b: number): number {
  switch (op) {
    case 'add': return (a + b) | 0;
    case 'sub': return (a - b) | 0;
    case 'sll': return a << (b & 31);
    case 'slt': return a < b ? 1 : 0;
    case 'sltu': return (a >>> 0) < (b >>> 0) ? 1 : 0;
    case 'xor': return a ^ b;
    case 'srl': return a >>> (b & 31) | 0;
    case 'sra': return a >> (b & 31);
    case 'or': return a | b;
    case 'and': return a & b;
    default: {
      const m = NOMES_M.indexOf(op);
      return m >= 0 ? extensaoM(m, a, b) : 0;
    }
  }
}

function condicao(f3: number, a: number, b: number): boolean {
  return [a === b, a !== b, false, false, a < b, a >= b, (a >>> 0) < (b >>> 0), (a >>> 0) >= (b >>> 0)][f3] ?? false;
}

/**
 * Sinais, fios ativos e valores de uma instrução no PC `pc`. `reg(n)` lê o registrador; `mem(endereco, bytes, comSinal)`
 * lê a memória de dados (só para o valor do load).
 */
export function datapath(w: number, pc: number, reg: (n: number) => number, mem: (a: number, n: 1 | 2 | 4, sinal: boolean) => number): Datapath {
  w >>>= 0;
  const op = w & 0x7f, rd = (w >>> 7) & 31, f3 = (w >>> 12) & 7, rs1 = (w >>> 15) & 31, rs2 = (w >>> 20) & 31, f7 = w >>> 25;
  const rd1 = rs1 ? reg(rs1) | 0 : 0, rd2 = rs2 ? reg(rs2) | 0 : 0;
  const pc4 = (pc + 4) >>> 0;
  const v: Valores = {
    pc, pc4, instr: w, rs1, rs2, rd, imm: null, rd1, rd2, srcb: null, alu: null, cond: null, memdados: null, endereco: null,
    pcalvo: null, resultado: null, pcprox: pc4,
  };
  const s: Sinais = { RegWrite: 0, ImmSrc: '—', ALUSrc: '—', ALUControl: '—', MemWrite: 0, ResultSrc: '—', Branch: 0, Jump: 0, PCSrc: 'PC+4' };
  const ativos = new Set<Fio>(['pc', 'pc4', 'instr', 'pcprox']);
  const usa = (...f: Fio[]) => f.forEach((x) => ativos.add(x));
  let nome = '?', formato = '?', resumo = '';
  const comImm = (t: Sinais['ImmSrc']) => { s.ImmSrc = t; v.imm = imediato(w, t); usa('imm'); };
  const naUla = (opUla: string, b: number, comImediato: boolean) => {
    s.ALUControl = opUla; s.ALUSrc = comImediato ? 1 : 0;
    v.srcb = b; v.alu = ula(opUla, rd1, b);
    usa('rs1', 'rd1', 'srcb', 'alu', ...(comImediato ? [] : (['rs2', 'rd2'] as Fio[])));
  };
  const escreve = (fonte: FonteResultado, valor: number) => {
    s.RegWrite = 1; s.ResultSrc = fonte; v.resultado = valor | 0; usa('rd', 'resultado');
  };
  let invalida: string | undefined;

  switch (op) {
    case 0x33: { // tipo R
      formato = 'R';
      const opUla = f7 === 1 ? NOMES_M[f3]! : f7 === 32 ? (f3 === 0 ? 'sub' : f3 === 5 ? 'sra' : '?') : OPS[f3]!;
      if (opUla === '?' || (f7 !== 0 && f7 !== 1 && f7 !== 32)) { invalida = 'funct7 inválido'; break; }
      nome = opUla;
      naUla(opUla, rd2, false);
      escreve('ULA', v.alu!);
      resumo = `Lê ${'rs1 e rs2'} do banco, a ULA faz ${opUla} e o resultado volta para rd.${f7 === 1 ? ' (Na extensão M, um multiplicador/divisor ao lado da ULA faz a conta.)' : ''}`;
      break;
    }
    case 0x13: { // tipo I aritmético
      formato = 'I';
      comImm('I');
      const opUla = f3 === 5 ? (f7 & 32 ? 'sra' : 'srl') : OPS[f3]!;
      nome = f3 === 1 || f3 === 5 ? `${opUla}i` : opUla === 'sltu' ? 'sltiu' : `${opUla}i`;
      // Deslocamentos usam só os 5 bits de baixo do imediato (shamt).
      naUla(opUla, f3 === 1 || f3 === 5 ? rs2 : v.imm!, true);
      escreve('ULA', v.alu!);
      resumo = 'Lê rs1, o gerador de imediatos monta o imediato do tipo I, a ULA calcula e o resultado volta para rd.';
      break;
    }
    case 0x03: { // loads
      const l = LOADS[f3];
      if (!l) { invalida = 'load com funct3 inválido'; break; }
      formato = 'I'; nome = l[0];
      comImm('I');
      naUla('add', v.imm!, true);
      v.endereco = v.alu! >>> 0;
      v.memdados = mem(v.endereco, l[1], l[2]);
      usa('memdados');
      escreve('Memória', v.memdados);
      resumo = 'A ULA soma rs1 + imediato (o endereço), a memória de dados lê e o valor lido volta para rd. É o caminho mais longo: passa por todos os blocos.';
      break;
    }
    case 0x23: { // stores
      const n = STORES[f3];
      if (!n) { invalida = 'store com funct3 inválido'; break; }
      formato = 'S'; nome = n;
      comImm('S');
      naUla('add', v.imm!, true);
      v.endereco = v.alu! >>> 0;
      s.MemWrite = 1;
      usa('rs2', 'rd2', 'wd');
      resumo = 'A ULA soma rs1 + imediato (o endereço) e rs2 vai direto para a entrada de dados da memória (WD). Nada volta para o banco.';
      break;
    }
    case 0x63: { // desvios
      const n = DESVIOS[f3];
      if (!n) { invalida = 'desvio com funct3 inválido'; break; }
      formato = 'B'; nome = n;
      comImm('B');
      s.Branch = 1; s.ALUSrc = 0;
      s.ALUControl = f3 >= 6 ? 'sltu' : f3 >= 4 ? 'slt' : 'sub';
      v.srcb = rd2; v.alu = ula(s.ALUControl, rd1, rd2);
      v.cond = condicao(f3, rd1, rd2);
      v.pcalvo = (pc + v.imm!) >>> 0;
      usa('rs1', 'rs2', 'rd1', 'rd2', 'srcb', 'alu', 'cond', 'pcalvo');
      if (v.cond) { s.PCSrc = 'PC+imm'; v.pcprox = v.pcalvo; }
      resumo = `A ULA compara rs1 e rs2 (${s.ALUControl}) e um somador ao lado calcula PC + imediato. ${v.cond ? 'A condição deu verdadeira: o PC vai para o alvo.' : 'A condição deu falsa: o PC segue para PC + 4.'}`;
      break;
    }
    case 0x6f: { // jal
      formato = 'J'; nome = 'jal';
      comImm('J');
      s.Jump = 1; s.PCSrc = 'PC+imm';
      v.pcalvo = (pc + v.imm!) >>> 0; v.pcprox = v.pcalvo;
      usa('pcalvo');
      if (rd) escreve('PC+4', pc4); else s.ResultSrc = '—';
      resumo = `O somador do alvo calcula PC + imediato para o próximo PC${rd ? ' e PC + 4 (o endereço de volta) vai para rd' : ''}. A ULA fica de fora.`;
      break;
    }
    case 0x67: { // jalr
      if (f3) { invalida = 'jalr com funct3 diferente de 0'; break; }
      formato = 'I'; nome = 'jalr';
      comImm('I');
      naUla('add', v.imm!, true);
      s.Jump = 1; s.PCSrc = 'ULA';
      v.pcprox = (v.alu! & ~1) >>> 0;
      if (rd) escreve('PC+4', pc4); else s.ResultSrc = '—';
      resumo = `A ULA soma rs1 + imediato e esse é o próximo PC (é assim que o ret volta)${rd ? '; PC + 4 vai para rd' : ''}.`;
      break;
    }
    case 0x37: // lui
      formato = 'U'; nome = 'lui';
      comImm('U');
      escreve('Imediato', v.imm!);
      resumo = 'O gerador de imediatos põe os 20 bits em cima (os 12 de baixo ficam 0) e o imediato vai direto para rd.';
      break;
    case 0x17: // auipc
      formato = 'U'; nome = 'auipc';
      comImm('U');
      v.pcalvo = (pc + v.imm!) | 0;
      usa('pcalvo');
      escreve('PC+imm', v.pcalvo);
      resumo = 'O somador do alvo calcula PC + imediato (U) e o resultado vai para rd (o "la" usa auipc + addi).';
      break;
    case 0x73:
      formato = 'I'; nome = w === 0x73 ? 'ecall' : w === 0x100073 ? 'ebreak' : '?';
      if (nome === '?') { invalida = 'instrução de sistema não suportada'; break; }
      resumo = nome === 'ecall'
        ? 'Chamada ao sistema: no processador de verdade ela gera uma exceção e o sistema operacional atende. Aqui o datapath só segue para PC + 4 (o simulador faz o que a7 pede).'
        : 'Ponto de parada para o depurador; o datapath só segue para PC + 4.';
      break;
    case 0x0f:
      formato = 'I'; nome = 'fence';
      resumo = 'fence ordena acessos à memória; num processador simples, sem cache, não faz nada.';
      break;
    default:
      invalida = w === 0 ? 'palavra 0 (memória vazia)' : 'opcode desconhecido';
  }
  if (invalida) return { nome: '?', formato: '?', sinais: s, ativos: ['pc', 'instr'], valores: v, resumo: `Instrução inválida: ${invalida}.`, invalida };
  return { nome, formato, sinais: s, ativos: [...ativos], valores: v, resumo };
}

/** Sinal pelo nome, como texto (para as perguntas dos exercícios): "1", "0", "I", "ULA", "add"… */
export function textoDoSinal(s: Sinais, nome: string): string | undefined {
  const v = (s as unknown as Record<string, string | number>)[nome];
  return v === undefined ? undefined : String(v);
}
