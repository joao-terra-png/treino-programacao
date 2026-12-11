// Simulador RISC-V no nível da ISA (RV32I + extensão M), com E/S dos labs, ecalls de console e passo para trás.
// Sem dependências do navegador: a página, os testes e o validador usam o mesmo.
import { ES, LAYOUT, type Montagem } from './montador.ts';

export const ABI = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7',
  's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'] as const;

/** Número do registrador por nome (x5, t0, fp…) ou undefined. */
export function numeroDoRegistrador(nome: string): number | undefined {
  const n = nome.trim().toLowerCase();
  const x = /^x(\d{1,2})$/.exec(n);
  if (x) return Number(x[1]) < 32 ? Number(x[1]) : undefined;
  if (n === 'fp') return 8;
  const i = (ABI as readonly string[]).indexOf(n);
  return i >= 0 ? i : undefined;
}

export type Parada =
  | { tipo: 'fim'; motivo: string }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'ebreak' };

/** O que um passo mudou (para desfazer e para destacar no painel). */
interface Desfazer {
  pc: number;
  reg?: [number, number];
  mem?: [number, number[]][];
  leds?: number;
  hex?: number;
  saida: number;
  lidos: number;
}

const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);
const hex8 = (v: number) => `0x${(v >>> 0).toString(16).padStart(8, '0')}`;

export class ErroExecucao extends Error {}

export class Maquina {
  readonly reg = new Int32Array(32);
  pc: number;
  mem: Uint8Array;
  leds = 0;
  hex = 0;
  /** Chaves (SW, 10 bits) e botões (KEY, 4 bits, ativos em 0 como na placa). */
  sw = 0;
  key = 0xf;
  saida = '';
  /** Entrada das ecalls de leitura e quanto já foi lido. */
  entrada: string;
  lidos = 0;
  passos = 0;
  parada: Parada | null = null;
  /** Último registrador e endereços de memória mudados (para destacar). */
  mudou: { reg?: number; mem?: number } = {};
  private historico: Desfazer[] = [];
  private static readonly MAX_HISTORICO = 200_000;
  readonly m: Montagem;
  private readonly historico_: boolean;

  /** historico = false: sem "voltar passo" (a correção roda milhões de instruções). */
  constructor(m: Montagem, entrada = '', historico = true) {
    // Sem "parameter properties": o validador roda este arquivo no Node, que só remove tipos.
    this.m = m;
    this.historico_ = historico;
    this.mem = m.mem.slice();
    this.pc = LAYOUT.text;
    this.reg[2] = LAYOUT.mem; // sp: a pilha começa no topo e desce
    this.reg[3] = LAYOUT.data; // gp
    this.entrada = entrada;
  }

  get podeVoltar() { return this.historico.length > 0; }

  // ---------- memória ----------

  private checar(a: number, n: number, escrita: boolean, op: string) {
    if (a % n !== 0) throw new ErroExecucao(`${op} em ${hex8(a)}: endereço desalinhado (${op} precisa de um múltiplo de ${n})`);
    if (a < 0 || a + n > this.mem.length) throw new ErroExecucao(`${op} em ${hex8(a)}: fora da memória (0x00000000 a ${hex8(this.mem.length - 1)})`);
    if (escrita && a < LAYOUT.data) throw new ErroExecucao(`${op} em ${hex8(a)}: escrita na área do código (.text vai até 0x1ff); faltou o "la" de um rótulo do .data?`);
  }

  ler(a: number, n: 1 | 2 | 4, comSinal: boolean, op = 'lw'): number {
    a >>>= 0;
    if (a >= ES.inicio && a < ES.fim) {
      // E/S dos labs: só KEY e SW respondem; o resto lê 0.
      const v = a === ES.KEY ? this.key & 0xf : a === ES.SW ? this.sw & 0x3ff : 0;
      return v;
    }
    this.checar(a, n, false, op);
    let v = 0;
    for (let k = n - 1; k >= 0; k--) v = (v << 8) | this.mem[a + k]!;
    return comSinal ? sx(v, 8 * n) : n === 4 ? v | 0 : v;
  }

  private escrever(a: number, n: 1 | 2 | 4, v: number, d: Desfazer, op: string) {
    a >>>= 0;
    if (a >= ES.inicio && a < ES.fim) {
      if (a === ES.LEDS) { d.leds = this.leds; this.leds = v & 0x3ff; }
      if (a === ES.HEX) { d.hex = this.hex; this.hex = v & 0xffffff; }
      return;
    }
    this.checar(a, n, true, op);
    (d.mem ??= []).push([a, Array.from(this.mem.subarray(a, a + n))]);
    for (let k = 0; k < n; k++) this.mem[a + k] = (v >>> (8 * k)) & 255;
    this.mudou.mem = a;
  }

  /** Palavra de 32 bits (leitura direta, sem E/S nem checagem; para os painéis). */
  palavra(a: number): number {
    return (this.mem[a]! | (this.mem[a + 1]! << 8) | (this.mem[a + 2]! << 16) | (this.mem[a + 3]! << 24)) | 0;
  }

  /** Texto terminado em \0 a partir de a (até max bytes). */
  texto(a: number, max = 10_000): string {
    const bytes: number[] = [];
    for (let i = a >>> 0; i < this.mem.length && bytes.length < max && this.mem[i] !== 0; i++) bytes.push(this.mem[i]!);
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // ---------- entrada das ecalls ----------

  private lerLinha(): string | null {
    if (this.lidos >= this.entrada.length) return null;
    const fim = this.entrada.indexOf('\n', this.lidos);
    const linha = this.entrada.slice(this.lidos, fim < 0 ? undefined : fim);
    this.lidos = fim < 0 ? this.entrada.length : fim + 1;
    return linha;
  }

  private lerInteiro(): number {
    const resto = this.entrada.slice(this.lidos);
    const m = /^\s*(-?\d+)/.exec(resto);
    if (!m) throw new ErroExecucao(resto.trim() ? `ecall de leitura de inteiro: "${resto.trim().split(/\s/)[0]}" não é um número` : 'ecall de leitura de inteiro: a entrada acabou');
    this.lidos += m[0].length;
    // Consome o fim da linha, como o RARS.
    if (this.entrada[this.lidos] === '\r') this.lidos++;
    if (this.entrada[this.lidos] === '\n') this.lidos++;
    return Number(m[1]) | 0;
  }

  // ---------- execução ----------

  private escreverReg(rd: number, v: number, d: Desfazer) {
    if (rd === 0) return;
    d.reg = [rd, this.reg[rd]!];
    this.reg[rd] = v;
    this.mudou.reg = rd;
  }

  private ecall(d: Desfazer) {
    const a0 = this.reg[10]!, a1 = this.reg[11]!, a2 = this.reg[12]!;
    switch (this.reg[17]) {
      case 1: this.saida += String(a0); return;
      case 4: this.saida += this.texto(a0); return;
      case 5: this.escreverReg(10, this.lerInteiro(), d); return;
      case 8: {
        // a0 = endereço do buffer, a1 = tamanho (com o \0); lê uma linha, guardando o \n como o RARS.
        const linha = this.lerLinha() ?? '';
        const bytes = new TextEncoder().encode(linha + '\n').slice(0, Math.max(0, a1 - 1));
        for (let i = 0; i <= bytes.length; i++) this.escrever(a0 + i, 1, bytes[i] ?? 0, d, 'ecall 8');
        return;
      }
      case 10: this.parada = { tipo: 'fim', motivo: 'ecall de saída (a7 = 10)' }; return;
      case 11: this.saida += String.fromCharCode(a0 & 0xff); return;
      case 12: {
        if (this.lidos >= this.entrada.length) throw new ErroExecucao('ecall de leitura de caractere: a entrada acabou');
        this.escreverReg(10, this.entrada.charCodeAt(this.lidos++), d);
        return;
      }
      case 34: this.saida += hex8(a0); return;
      case 35: this.saida += `0b${(a0 >>> 0).toString(2).padStart(32, '0')}`; return;
      case 36: this.saida += String(a0 >>> 0); return;
      case 63: {
        // read(0, buf, n), como no Linux (qemu-riscv32 dos labs)
        const bytes = new TextEncoder().encode(this.entrada.slice(this.lidos)).slice(0, Math.max(0, a2));
        const lidos = new TextDecoder().decode(bytes).length;
        this.lidos += lidos;
        for (let i = 0; i < bytes.length; i++) this.escrever(a1 + i, 1, bytes[i]!, d, 'ecall 63');
        this.escreverReg(10, bytes.length, d);
        return;
      }
      case 64: {
        // write(1 ou 2, buf, n)
        if (a0 !== 1 && a0 !== 2) throw new ErroExecucao(`ecall write (a7 = 64): o descritor ${a0} não existe (use 1, a saída)`);
        const bytes = new Uint8Array(Math.max(0, a2));
        for (let i = 0; i < bytes.length; i++) bytes[i] = this.ler(a1 + i, 1, false, 'ecall 64');
        this.saida += new TextDecoder().decode(bytes);
        this.escreverReg(10, a2, d);
        return;
      }
      case 93:
        if (a0 !== 0) this.parada = { tipo: 'erro', mensagem: `o programa saiu com código ${a0} (ecall 93)` };
        else this.parada = { tipo: 'fim', motivo: 'ecall exit (a7 = 93)' };
        return;
      default:
        throw new ErroExecucao(`ecall com a7 = ${this.reg[17]} não existe (use 1, 4, 5, 10, 11… — veja a teoria)`);
    }
  }

  /** Executa uma instrução. Devolve a parada, se houve. */
  passo(): Parada | null {
    if (this.parada) return this.parada;
    const pc = this.pc;
    if (pc === this.m.fimTexto) return (this.parada = { tipo: 'fim', motivo: 'chegou ao fim do código' });
    if (pc < LAYOUT.text || pc >= this.m.fimTexto || pc % 4 !== 0) {
      return (this.parada = { tipo: 'erro', mensagem: `o PC (${hex8(pc)}) saiu do código (0x0 a ${hex8(this.m.fimTexto - 4)}): um desvio ou ret para o lugar errado?` });
    }
    const w = this.palavra(pc) >>> 0;
    const d: Desfazer = { pc, saida: this.saida.length, lidos: this.lidos };
    this.mudou = {};
    try {
      const fim = this.executar(w, d);
      if (this.historico_) {
        this.historico.push(d);
        // Passou do limite: esquece a metade mais antiga de uma vez (shift a cada passo seria O(n)).
        if (this.historico.length > Maquina.MAX_HISTORICO) this.historico.splice(0, Maquina.MAX_HISTORICO / 2);
      }
      this.passos++;
      if (fim?.tipo === 'ebreak') return fim;
      if (fim) return (this.parada = fim);
      return this.parada;
    } catch (e) {
      if (!(e instanceof ErroExecucao)) throw e;
      this.desfazer(d);
      return (this.parada = { tipo: 'erro', mensagem: `${e.message} (instrução em ${hex8(pc)})` });
    }
  }

  private executar(w: number, d: Desfazer): Parada | null {
    const op = w & 0x7f, rd = (w >>> 7) & 31, f3 = (w >>> 12) & 7, rs1 = (w >>> 15) & 31, rs2 = (w >>> 20) & 31, f7 = w >>> 25;
    const a = this.reg[rs1]!, b = this.reg[rs2]!;
    const iI = sx(w >>> 20, 12);
    const iS = sx(((w >>> 25) << 5) | ((w >>> 7) & 31), 12);
    const iB = sx((((w >>> 31) & 1) << 12) | (((w >>> 7) & 1) << 11) | (((w >>> 25) & 63) << 5) | (((w >>> 8) & 15) << 1), 13);
    const iJ = sx((((w >>> 31) & 1) << 20) | (((w >>> 12) & 255) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 1023) << 1), 21);
    let proximo = this.pc + 4;
    const invalida = () => { throw new ErroExecucao(`instrução inválida ${hex8(w)}`); };
    switch (op) {
      case 0x37: this.escreverReg(rd, w & 0xfffff000, d); break; // lui
      case 0x17: this.escreverReg(rd, (this.pc + (w & 0xfffff000)) | 0, d); break; // auipc
      case 0x6f: // jal
        if (rd === 0 && iJ === 0) { this.pc = proximo - 4; return { tipo: 'fim', motivo: 'laço em si mesmo (j para a mesma linha), como o "fim: j fim" dos labs' }; }
        this.escreverReg(rd, proximo, d);
        proximo = this.pc + iJ;
        break;
      case 0x67: // jalr
        if (f3) invalida();
        this.escreverReg(rd, proximo, d);
        proximo = (a + iI) & ~1;
        break;
      case 0x63: { // desvios
        const cond = [a === b, a !== b, false, false, a < b, a >= b, (a >>> 0) < (b >>> 0), (a >>> 0) >= (b >>> 0)][f3];
        if (f3 === 2 || f3 === 3) invalida();
        if (cond) proximo = this.pc + iB;
        break;
      }
      case 0x03: { // loads
        const t = [[1, true, 'lb'], [2, true, 'lh'], [4, true, 'lw'], null, [1, false, 'lbu'], [2, false, 'lhu']][f3] as [1 | 2 | 4, boolean, string] | null | undefined;
        if (!t) invalida();
        this.escreverReg(rd, this.ler(a + iI, t![0], t![1], t![2]), d);
        break;
      }
      case 0x23: { // stores
        const n = ([1, 2, 4] as const)[f3];
        if (n === undefined) invalida();
        this.escrever(a + iS, n!, b, d, ['sb', 'sh', 'sw'][f3]!);
        break;
      }
      case 0x13: { // op-imm
        const sh = rs2;
        let v: number;
        switch (f3) {
          case 0: v = a + iI; break;
          case 1: v = a << sh; break;
          case 2: v = a < iI ? 1 : 0; break;
          case 3: v = (a >>> 0) < (iI >>> 0) ? 1 : 0; break;
          case 4: v = a ^ iI; break;
          case 5: v = f7 & 32 ? a >> sh : a >>> sh; break;
          case 6: v = a | iI; break;
          default: v = a & iI;
        }
        this.escreverReg(rd, v | 0, d);
        break;
      }
      case 0x33: {
        let v: number;
        if (f7 === 1) v = extensaoM(f3, a, b);
        else if (f7 !== 0 && f7 !== 32) return invalida();
        else {
          const sub = f7 === 32;
          switch (f3) {
            case 0: v = sub ? a - b : a + b; break;
            case 1: v = a << (b & 31); break;
            case 2: v = a < b ? 1 : 0; break;
            case 3: v = (a >>> 0) < (b >>> 0) ? 1 : 0; break;
            case 4: v = a ^ b; break;
            case 5: v = sub ? a >> (b & 31) : a >>> (b & 31); break;
            case 6: v = a | b; break;
            default: v = a & b;
          }
        }
        this.escreverReg(rd, v | 0, d);
        break;
      }
      case 0x0f: break; // fence: nada a fazer num processador sem cache
      case 0x73:
        if (w === 0x00000073) { this.ecall(d); break; }
        if (w === 0x00100073) { this.pc = proximo; return { tipo: 'ebreak' }; }
        return invalida();
      default:
        if (w === 0) throw new ErroExecucao('instrução 0x00000000 (memória vazia): o programa passou do fim do código?');
        return invalida();
    }
    this.pc = proximo >>> 0;
    if (this.saida.length > 1 << 20) throw new ErroExecucao('a saída passou de 1 MB');
    return null;
  }

  private desfazer(d: Desfazer) {
    this.pc = d.pc;
    if (d.reg) this.reg[d.reg[0]] = d.reg[1];
    for (const [a, bytes] of [...(d.mem ?? [])].reverse()) bytes.forEach((v, k) => { this.mem[a + k] = v; });
    if (d.leds !== undefined) this.leds = d.leds;
    if (d.hex !== undefined) this.hex = d.hex;
    this.saida = this.saida.slice(0, d.saida);
    this.lidos = d.lidos;
  }

  /** Volta uma instrução. */
  voltar(): boolean {
    const d = this.historico.pop();
    if (!d) return false;
    this.desfazer(d);
    this.passos--;
    this.parada = null;
    this.mudou = { ...(d.reg ? { reg: d.reg[0] } : {}), ...(d.mem ? { mem: d.mem[0]![0] } : {}) };
    return true;
  }

  /** Roda até parar, até um breakpoint (endereço) ou até o limite de instruções. */
  rodar(limite: number, breakpoints?: Set<number>, pararNoEbreak = false): Parada | 'limite' | 'breakpoint' {
    for (let n = 0; n < limite; n++) {
      if (n > 0 && breakpoints?.has(this.pc)) return 'breakpoint';
      const p = this.passo();
      if (p?.tipo === 'ebreak') { if (pararNoEbreak) return p; continue; }
      if (p) return p;
    }
    return 'limite';
  }
}

/** mul, mulh, mulhsu, mulhu, div, divu, rem, remu (com os casos de divisão por zero e estouro da especificação). */
export function extensaoM(f3: number, a: number, b: number): number {
  const A = BigInt(a), B = BigInt(b), Au = BigInt(a >>> 0), Bu = BigInt(b >>> 0);
  switch (f3) {
    case 0: return Math.imul(a, b);
    case 1: return Number(BigInt.asIntN(32, (A * B) >> 32n));
    case 2: return Number(BigInt.asIntN(32, (A * Bu) >> 32n));
    case 3: return Number(BigInt.asIntN(32, (Au * Bu) >> 32n));
    case 4: return b === 0 ? -1 : a === -0x80000000 && b === -1 ? a : Math.trunc(a / b) | 0;
    case 5: return b === 0 ? -1 : Math.trunc((a >>> 0) / (b >>> 0)) | 0;
    case 6: return b === 0 ? a : a === -0x80000000 && b === -1 ? 0 : a % b | 0;
    default: return b === 0 ? a : ((a >>> 0) % (b >>> 0)) | 0;
  }
}
