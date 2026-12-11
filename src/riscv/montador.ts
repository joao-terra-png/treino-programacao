// Montador RISC-V do site: o montador e o desmontador do Simulador DE0-CV (cópias idênticas em vendor/,
// avaliadas a partir do texto) + o que o site precisa a mais: extensão M e endereços dos rótulos.
// Sem dependências do navegador: os testes e o validador usam direto.

/** O texto dos dois arquivos de vendor/ (o navegador lê com ?raw; o validador, do disco). */
export interface Fontes { rvasm: string; rvdis: string }

/**
 * Mapa de memória igual ao dos labs (menotti/aoc, lab 10 e riscv.ld): .text em 0x0 (até 0x1FF), .data em 0x200,
 * E/S mapeada em 0x100–0x1FF. A memória tem 64 KB e a pilha começa no topo.
 */
export const LAYOUT = { text: 0x0, data: 0x200, mem: 0x10000 } as const;

/** E/S dos labs 06 e 08 (top.sv): sw em LEDS/HEX acende a placa; lw em KEY/SW lê os botões e as chaves. */
export const ES = { inicio: 0x100, fim: 0x200, LEDS: 0x104, HEX: 0x108, KEY: 0x110, SW: 0x120 } as const;

export interface ErroMontagem { linha: number; mensagem: string }

export interface Montagem {
  erros: ErroMontagem[];
  /** Imagem da memória inteira (64 KB) com o código e os dados. */
  mem: Uint8Array;
  /** Endereço de cada instrução → linha do código (1 = primeira). */
  pcLinha: Map<number, number>;
  fimTexto: number;
  fimDados: number;
  /** Rótulos (nome → endereço), na ordem em que aparecem. */
  rotulos: Map<string, number>;
}

export interface Ferramentas {
  montar(codigo: string): Montagem;
  /** Texto da instrução (nomes da ABI e pseudo-instruções), como no painel do simulador DE0-CV. */
  desmontar(palavra: number, pc: number): string;
}

interface RvAsm {
  build(src: string, layout: { text: number; data: number; mem: number }): {
    mem: Uint8Array; errors: { line: number; msg: string }[]; pcLine: Record<number, number>; textEnd: number; dataEnd: number;
  };
}
interface RvDis { disasm(w: number, pc: number): { text: string; bad?: boolean } }

/** Extensão M: mesmo formato R do add, com funct7 = 1. */
export const EXTENSAO_M: Record<string, number> = { mul: 0, mulh: 1, mulhsu: 2, mulhu: 3, div: 4, divu: 5, rem: 6, remu: 7 };
const NOMES_M = Object.keys(EXTENSAO_M);

const ROTULO = /^\s*([A-Za-z_.$][\w.$]*)\s*:/;
const semComentario = (l: string) => l.replace(/#.*$/, '').replace(/\/\/.*$/, '');

const utf8Escapado = (c: string) => [...new TextEncoder().encode(c)].map((b) => `\\u00${b.toString(16).padStart(2, '0')}`).join('');

/** Troca as instruções da extensão M por "add" com os mesmos operandos (corrigidas depois de montar). */
function trocarM(linhas: string[]) {
  const m = new Map<number, string>();
  const fonte = linhas.map((bruta, i) => {
    let s = semComentario(bruta);
    let prefixo = '';
    let r: RegExpExecArray | null;
    while ((r = ROTULO.exec(s))) { prefixo += r[0]; s = s.slice(r[0].length); }
    const op = /^\s*(\S+)(.*)$/.exec(s);
    // O montador grava 1 byte por caractere (Latin-1); como o GNU as, o texto vira UTF-8: "á" → "\u00c3\u00a1".
    if (op && /^\.(string|ascii|asciz)$/i.test(op[1]!)) return bruta.replace(/[^\x00-\x7f]/g, utf8Escapado);
    if (!op || EXTENSAO_M[op[1]!.toLowerCase()] === undefined) return bruta;
    m.set(i + 1, op[1]!.toLowerCase());
    return `${prefixo} add${op[2]}`;
  });
  return { fonte: fonte.join('\n'), linhasM: m };
}

function nomesDosRotulos(linhas: string[]): string[] {
  const nomes: string[] = [];
  for (const l of linhas) {
    let s = semComentario(l);
    let r: RegExpExecArray | null;
    while ((r = ROTULO.exec(s))) { if (!nomes.includes(r[1]!)) nomes.push(r[1]!); s = s.slice(r[0].length); }
  }
  return nomes;
}

const ler32 = (mem: Uint8Array, a: number) => (mem[a]! | (mem[a + 1]! << 8) | (mem[a + 2]! << 16) | (mem[a + 3]! << 24)) >>> 0;
const escrever32 = (mem: Uint8Array, a: number, v: number) => { for (let k = 0; k < 4; k++) mem[a + k] = (v >>> (8 * k)) & 255; };
const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);

export function criarFerramentas(f: Fontes): Ferramentas {
  // Os arquivos de vendor/ são scripts comuns: avaliados aqui, devolvem as fábricas DE0RvAsm e DE0RvDis.
  const asm = (new Function(`${f.rvasm}\nreturn DE0RvAsm;`) as () => () => RvAsm)()();
  const dis = (new Function(`${f.rvdis}\nreturn DE0RvDis;`) as () => () => RvDis)()();
  const ABI = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7',
    's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'];

  /**
   * O montador não devolve os rótulos: monta de novo com um "la x0, rótulo" por rótulo no fim do .text e lê o
   * imediato de cada um (addi, ou lui + addi). Os "la" ficam depois de tudo, então nada muda de lugar.
   */
  function enderecos(fonte: string, nLinhas: number, nomes: string[]): Map<string, number> {
    const rotulos = new Map<string, number>();
    if (!nomes.length) return rotulos;
    const r = asm.build(`${fonte}\n.text\n${nomes.map((n) => `la x0, ${n}`).join('\n')}`, LAYOUT);
    const porLinha = new Map<number, number[]>();
    for (const [pc, linha] of Object.entries(r.pcLine)) {
      if (linha > nLinhas + 1) porLinha.set(linha, [...(porLinha.get(linha) ?? []), Number(pc)]);
    }
    nomes.forEach((n, i) => {
      const pcs = (porLinha.get(nLinhas + 2 + i) ?? []).sort((a, b) => a - b);
      if (!pcs.length) return;
      const w0 = ler32(r.mem, pcs[0]!);
      let v = (w0 & 0x7f) === 0x37 ? (w0 & 0xfffff000) | 0 : sx(w0 >>> 20, 12);
      if (pcs.length > 1) v = (v + sx(ler32(r.mem, pcs[1]!) >>> 20, 12)) | 0;
      rotulos.set(n, v);
    });
    return rotulos;
  }

  return {
    montar(codigo) {
      const linhas = codigo.replace(/\r\n?/g, '\n').split('\n');
      const { fonte, linhasM } = trocarM(linhas);
      const r = asm.build(fonte, LAYOUT);
      const erros = r.errors.map((e) => {
        const op = linhasM.get(e.line);
        let mensagem = op ? e.msg.replace(/^add\b/, op) : e.msg;
        // O "la"/"li" de um rótulo definido depois precisa caber em 12 bits (o montador reserva 1 instrução).
        if (/tamanho inesperado/.test(mensagem)) mensagem += ': o rótulo está acima de 0x7FF; use dados menores ou defina-o antes';
        return { linha: e.line, mensagem };
      });
      const pcLinha = new Map<number, number>();
      for (const [pc, linha] of Object.entries(r.pcLine)) {
        const a = Number(pc);
        pcLinha.set(a, linha);
        const op = linhasM.get(linha);
        if (op) escrever32(r.mem, a, ler32(r.mem, a) | (1 << 25) | (EXTENSAO_M[op]! << 12));
      }
      const rotulos = erros.length ? new Map<string, number>() : enderecos(fonte, linhas.length, nomesDosRotulos(linhas));
      return { erros, mem: r.mem, pcLinha, fimTexto: r.textEnd, fimDados: r.dataEnd, rotulos };
    },
    desmontar(w, pc) {
      w >>>= 0;
      if ((w & 0x7f) === 0x33 && w >>> 25 === 1) {
        return `${NOMES_M[(w >>> 12) & 7]} ${ABI[(w >>> 7) & 31]}, ${ABI[(w >>> 15) & 31]}, ${ABI[(w >>> 20) & 31]}`;
      }
      return dis.disasm(w, pc).text;
    },
  };
}
