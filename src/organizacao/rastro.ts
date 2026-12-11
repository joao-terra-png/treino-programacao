// Rastro de execução de um programa RISC-V: a CPU do site (src/riscv/cpu.ts) roda o programa e, para cada instrução
// executada, guardamos o que o pipeline e a cache precisam (registradores lidos/escritos, desvio tomado, endereço
// acessado). Puro e sem navegador: a página, os testes e o validador usam o mesmo.
import { Maquina, type Parada } from '../riscv/cpu.ts';
import { ES, type Ferramentas, type Montagem } from '../riscv/montador.ts';

export type Classe = 'alu' | 'mul' | 'load' | 'store' | 'desvio' | 'salto' | 'sistema';

export interface Executada {
  pc: number;
  palavra: number;
  /** Texto desmontado (nomes da ABI). */
  texto: string;
  /** Linha do código (1 = primeira) ou 0 se não souber. */
  linha: number;
  classe: Classe;
  /** Registradores lidos (sem o x0). */
  le: number[];
  /** Registrador escrito (null se nenhum ou x0). */
  escreve: number | null;
  /** Desvios e saltos: o PC seguinte não é pc + 4. */
  tomado: boolean;
  /** PC da próxima instrução executada. */
  proximo: number;
  /** Load/store fora da E/S: endereço, tamanho e se é escrita (a E/S mapeada não passa pela cache). */
  mem?: { endereco: number; bytes: number; escrita: boolean };
}

export interface Rastro {
  instrucoes: Executada[];
  /** Erro de montagem ou de execução (o rastro vai até a instrução anterior). */
  erro?: string;
  /** Parou pelo limite (laço infinito ou programa longo demais). */
  truncado: boolean;
  montagem?: Montagem;
}

const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);

/** Classe, registradores lidos e escrito de uma palavra (as ecalls leem a7 e a0–a2 e podem escrever a0). */
export function decodificar(w: number, a7 = 0): Pick<Executada, 'classe' | 'le' | 'escreve'> {
  const op = w & 0x7f, rd = (w >>> 7) & 31, rs1 = (w >>> 15) & 31, rs2 = (w >>> 20) & 31;
  const r = (...x: number[]) => [...new Set(x.filter((n) => n !== 0))];
  const d = rd === 0 ? null : rd;
  switch (op) {
    case 0x33: return { classe: w >>> 25 === 1 ? 'mul' : 'alu', le: r(rs1, rs2), escreve: d };
    case 0x13: return { classe: 'alu', le: r(rs1), escreve: d };
    case 0x37: case 0x17: return { classe: 'alu', le: [], escreve: d };
    case 0x03: return { classe: 'load', le: r(rs1), escreve: d };
    case 0x23: return { classe: 'store', le: r(rs1, rs2), escreve: null };
    case 0x63: return { classe: 'desvio', le: r(rs1, rs2), escreve: null };
    case 0x6f: return { classe: 'salto', le: [], escreve: d };
    case 0x67: return { classe: 'salto', le: r(rs1), escreve: d };
    case 0x73: return { classe: 'sistema', le: w === 0x73 ? r(17, 10, 11, 12) : [], escreve: w === 0x73 && [5, 12, 63, 64].includes(a7) ? 10 : null };
    default: return { classe: 'alu', le: [], escreve: null };
  }
}

/** Monta e roda o programa guardando cada instrução executada (até `limite`). */
export function rastrear(f: Ferramentas, codigo: string, limite = 100_000, entrada = ''): Rastro {
  const m = f.montar(codigo);
  if (m.erros.length) {
    const e = m.erros[0]!;
    return { instrucoes: [], erro: e.linha ? `linha ${e.linha}: ${e.mensagem}` : e.mensagem, truncado: false };
  }
  return rastrearMontagem(f, m, limite, entrada);
}

export function rastrearMontagem(f: Ferramentas, m: Montagem, limite = 100_000, entrada = ''): Rastro {
  const maq = new Maquina(m, entrada, false);
  const instrucoes: Executada[] = [];
  let parada: Parada | null = null;
  while (instrucoes.length < limite) {
    const pc = maq.pc;
    if (pc < m.fimTexto && pc >= 0 && pc % 4 === 0) {
      const w = maq.palavra(pc) >>> 0;
      const info = decodificar(w, maq.reg[17]);
      const op = w & 0x7f;
      let mem: Executada['mem'];
      if (op === 0x03 || op === 0x23) {
        const imm = op === 0x03 ? sx(w >>> 20, 12) : sx(((w >>> 25) << 5) | ((w >>> 7) & 31), 12);
        const endereco = (maq.reg[(w >>> 15) & 31]! + imm) >>> 0;
        const bytes = 1 << ((w >>> 12) & 3);
        if (endereco < ES.inicio || endereco >= ES.fim) mem = { endereco, bytes, escrita: op === 0x23 };
      }
      const p = maq.passo();
      if (p?.tipo === 'erro') { parada = p; break; }
      // A instrução que termina o programa (ecall 10, "fim: j fim") também conta.
      const proximo = maq.pc;
      instrucoes.push({
        pc, palavra: w, texto: f.desmontar(w, pc), linha: m.pcLinha.get(pc) ?? 0, ...info,
        tomado: (op === 0x63 || op === 0x6f || op === 0x67) && proximo !== pc + 4, proximo, ...(mem ? { mem } : {}),
      });
      if (p && p.tipo !== 'ebreak') break;
    } else {
      parada = maq.passo();
      break;
    }
  }
  const truncado = instrucoes.length >= limite && !maq.parada;
  return {
    instrucoes, truncado, montagem: m,
    ...(parada?.tipo === 'erro' ? { erro: parada.mensagem } : {}),
  };
}

/** Texto e linha da instrução num endereço do código (para as linhas descartadas do pipeline). */
export function lerDoCodigo(f: Ferramentas, m: Montagem): (pc: number) => { texto: string; linha: number } | null {
  return (pc) => {
    if (pc < 0 || pc >= m.fimTexto || pc % 4) return null;
    const w = (m.mem[pc]! | (m.mem[pc + 1]! << 8) | (m.mem[pc + 2]! << 16) | (m.mem[pc + 3]! << 24)) >>> 0;
    return { texto: f.desmontar(w, pc), linha: m.pcLinha.get(pc) ?? 0 };
  };
}
