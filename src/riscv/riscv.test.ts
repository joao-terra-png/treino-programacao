import { describe, expect, it } from 'vitest';
import rvasm from './vendor/rvasm.js?raw';
import rvdis from './vendor/rvdis.js?raw';
import { riscv } from './index';
import { Maquina, extensaoM } from './cpu';
import { descreverEstado, executarRiscv, lerConferir, lerPreparacao } from './nucleo';
import { ES } from './montador';

// Cópias idênticas de sim/rvasm.js e sim/rvdis.js do simulador-de0-cv, commit 41822f5 (vendor/LEIAME.md).
const SHA256 = {
  rvasm: '4b362a5d751813d6f5dd0d53dbb8e06c0c36c0f10bbf57e287dd99bffcb3610d',
  rvdis: '82729480395857a7abba72095e52b495ed42a1a0f6d456ec3f23d87c4fa40f4b',
};

async function sha256(texto: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto.replace(/\r\n/g, '\n')));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function roda(codigo: string, preparacao = '', entrada = '') {
  const e = executarRiscv(riscv, codigo, entrada, preparacao);
  if (e.r.status !== 'ok') throw new Error(`${e.r.status}: ${e.r.stderr}`);
  return e.maquina!;
}
const reg = (m: Maquina, nome: string) => m.reg[['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5'].indexOf(nome)];

describe('montador (cópia do simulador DE0-CV)', () => {
  it('rvasm.js e rvdis.js são idênticos aos do simulador', async () => {
    expect(await sha256(rvasm)).toBe(SHA256.rvasm);
    expect(await sha256(rvdis)).toBe(SHA256.rvdis);
  });

  it('monta igual ao GNU as (palavras conferidas com riscv64-unknown-elf-as)', () => {
    const m = riscv.montar('add a0, a1, a2\naddi t0, zero, -1\nsw a0, 8(sp)\nlui a0, 0x12345\nbeq a0, a1, fim\nfim: jal ra, fim');
    const w = (a: number) => (m.mem[a]! | (m.mem[a + 1]! << 8) | (m.mem[a + 2]! << 16) | (m.mem[a + 3]! << 24)) >>> 0;
    expect([0, 4, 8, 12, 16, 20].map(w)).toEqual([0x00c58533, 0xfff00293, 0x00a12423, 0x12345537, 0x00b50263, 0x000000ef]);
  });

  it('extensão M: mul/div/rem com funct7 = 1, e desmonta', () => {
    const m = riscv.montar('mul a0, a1, a2\ndivu t0, t1, t2  # comentário\nloop: remu s0, s1, a0');
    const w = (a: number) => (m.mem[a]! | (m.mem[a + 1]! << 8) | (m.mem[a + 2]! << 16) | (m.mem[a + 3]! << 24)) >>> 0;
    expect(m.erros).toEqual([]);
    expect(w(0)).toBe(0x02c58533);
    expect(w(4)).toBe(0x027352b3);
    expect(riscv.desmontar(w(8), 8)).toBe('remu s0, s1, a0');
    expect(riscv.desmontar(w(0), 0)).toBe('mul a0, a1, a2');
    expect(riscv.montar('mul a0, a1').erros[0]!.mensagem).toMatch(/^mul espera 3/);
  });

  it('acha os endereços dos rótulos (do .text e do .data)', () => {
    const m = riscv.montar('.text\nmain: la t0, x\n li a0, 1\nfim: j fim\n.data\nx: .word 5\ny: .space 2000\nz: .byte 1');
    expect(Object.fromEntries(m.rotulos)).toEqual({ main: 0, fim: 8, x: 0x200, y: 0x204, z: 0x204 + 2000 });
  });

  it('erros com a linha', () => {
    expect(riscv.montar('nop\naddx a0, a1, a2').erros).toEqual([{ linha: 2, mensagem: 'instrução desconhecida: "addx"' }]);
  });
});

describe('simulador: suíte por instrução', () => {
  it.each([
    ['add', 'li a1, 7\nli a2, -3\nadd a0, a1, a2', 4],
    ['sub', 'li a1, 7\nli a2, 10\nsub a0, a1, a2', -3],
    ['addi', 'li a1, 5\naddi a0, a1, -6', -1],
    ['and/andi', 'li a1, 12\nandi a0, a1, 10', 8],
    ['or', 'li a1, 12\nli a2, 3\nor a0, a1, a2', 15],
    ['xor', 'li a1, 12\nli a2, 10\nxor a0, a1, a2', 6],
    ['sll', 'li a1, 3\nli a2, 4\nsll a0, a1, a2', 48],
    ['srl (lógico)', 'li a1, -16\nsrli a0, a1, 28', 15],
    ['sra (aritmético)', 'li a1, -16\nsrai a0, a1, 2', -4],
    ['slt', 'li a1, -1\nli a2, 1\nslt a0, a1, a2', 1],
    ['sltu (sem sinal)', 'li a1, -1\nli a2, 1\nsltu a0, a1, a2', 0],
    ['slti', 'li a1, 3\nslti a0, a1, 4', 1],
    ['lui + addi (li grande)', 'li a0, 0x12345678', 0x12345678],
    ['auipc', 'nop\nauipc a0, 1', 0x1004],
    ['mul', 'li a1, -6\nli a2, 7\nmul a0, a1, a2', -42],
    ['mulh', 'li a1, 0x40000000\nli a2, 8\nmulh a0, a1, a2', 2],
    ['mulhu', 'li a1, -1\nli a2, -1\nmulhu a0, a1, a2', -2],
    ['div (trunca para zero)', 'li a1, -7\nli a2, 2\ndiv a0, a1, a2', -3],
    ['rem (sinal do dividendo)', 'li a1, -7\nli a2, 2\nrem a0, a1, a2', -1],
    ['divu', 'li a1, -2\nli a2, 2\ndivu a0, a1, a2', 0x7fffffff],
    ['div por zero = -1', 'li a1, 5\ndiv a0, a1, zero', -1],
    ['rem por zero = dividendo', 'li a1, 5\nrem a0, a1, zero', 5],
    ['x0 é sempre zero', 'li zero, 5\nmv a0, zero', 0],
  ])('%s', (_n, codigo, esperado) => {
    expect(reg(roda(codigo), 'a0')).toBe(esperado);
  });

  it('extensaoM: estouro de div', () => {
    expect(extensaoM(4, -0x80000000, -1)).toBe(-0x80000000);
    expect(extensaoM(6, -0x80000000, -1)).toBe(0);
  });

  it('loads e stores (com e sem sinal, little-endian)', () => {
    const m = roda('la t0, x\nlw a0, 0(t0)\nlb a1, 0(t0)\nlbu a2, 0(t0)\nlh a3, 2(t0)\nlhu a4, 2(t0)\nli t1, 0x1234\nsh t1, 4(t0)\nsb t1, 7(t0)\n.data\nx: .word 0x8001F0FF\n.word 0');
    expect([reg(m, 'a0'), reg(m, 'a1'), reg(m, 'a2'), reg(m, 'a3'), reg(m, 'a4')]).toEqual([0x8001f0ff | 0, -1, 255, -32767, 0x8001]);
    expect(m.palavra(0x204)).toBe(0x34001234);
  });

  it('desvios e laços: soma de 1 a 10', () => {
    const m = roda('li a0, 0\nli t0, 1\nli t1, 10\nlaco: bgt t0, t1, fim\nadd a0, a0, t0\naddi t0, t0, 1\nj laco\nfim: nop');
    expect(reg(m, 'a0')).toBe(55);
  });

  it('bltu/bgeu comparam sem sinal', () => {
    expect(reg(roda('li a0, 0\nli t0, -1\nli t1, 1\nbltu t0, t1, x\nli a0, 9\nx: nop'), 'a0')).toBe(9);
    expect(reg(roda('li a0, 0\nli t0, -1\nli t1, 1\nbgeu t0, t1, x\nli a0, 9\nx: nop'), 'a0')).toBe(0);
  });

  it('call/ret e pilha: fatorial recursivo', () => {
    const codigo = `li a0, 6
call fat
j fim
fat: addi sp, sp, -8
sw ra, 4(sp)
sw a0, 0(sp)
li t0, 1
ble a0, t0, base
addi a0, a0, -1
call fat
lw t1, 0(sp)
mul a0, a0, t1
j volta
base: li a0, 1
volta: lw ra, 4(sp)
addi sp, sp, 8
ret
fim: j fim`;
    const m = roda(codigo);
    expect(reg(m, 'a0')).toBe(720);
    expect(reg(m, 'sp')).toBe(0x10000);
  });

  it('ecalls de console (RARS e Linux)', () => {
    const m = roda(`li a0, -5
li a7, 1
ecall
la a0, msg
li a7, 4
ecall
li a0, 'x'
li a7, 11
ecall
li a7, 5
ecall
mv s0, a0
li a0, 1
la a1, msg
li a2, 2
li a7, 64
ecall
li a7, 10
ecall
li a0, 99
.data
msg: .string "Olá\\n"`, '', '42\n');
    expect(m.saida).toBe('-5Olá\nxOl');
    expect(reg(m, 's0')).toBe(42);
    expect(reg(m, 'a0')).toBe(2);
  });

  it('E/S dos labs: LEDs, displays, chaves e botões', () => {
    const m = roda(`li t0, ${ES.SW}\nlw t1, 0(t0)\nli t0, ${ES.LEDS}\nsw t1, 0(t0)\nli t0, ${ES.KEY}\nlw a0, 0(t0)\nli t0, ${ES.HEX}\nli t1, 0x123456\nsw t1, 0(t0)`, 'sw = 0b1010000011\nkey = 0b1101');
    expect(m.leds).toBe(0b1010000011);
    expect(m.hex).toBe(0x123456);
    expect(reg(m, 'a0')).toBe(0b1101);
  });

  it('para no "j fim" dos labs e no fim do código', () => {
    const m = roda('li a0, 1\nfim: j fim\nli a0, 2');
    expect(m.parada).toMatchObject({ tipo: 'fim' });
    expect(reg(m, 'a0')).toBe(1);
  });

  it('erros: desalinhado, fora da memória, escrita no código, laço infinito', () => {
    expect(executarRiscv(riscv, 'li t0, 0x202\nlw a0, 0(t0)', '').r).toMatchObject({ status: 'runtime_error', diagnostics: [{ line: 2 }] });
    expect(executarRiscv(riscv, 'li t0, 0x20000\nlw a0, 0(t0)', '').r.stderr).toMatch(/fora da memória/);
    expect(executarRiscv(riscv, 'sw a0, 0(zero)', '').r.stderr).toMatch(/área do código/);
    expect(executarRiscv(riscv, 'x: addi a0, a0, 1\nj x', '').r.status).toBe('timeout');
    expect(executarRiscv(riscv, 'add a0', '').r).toMatchObject({ status: 'compile_error', diagnostics: [{ line: 1 }] });
  });

  it('voltar passo desfaz registradores, memória e saída', () => {
    const m = new Maquina(riscv.montar('la t0, x\nli t1, 7\nsw t1, 0(t0)\nli a0, 65\nli a7, 11\necall\n.data\nx: .word 3'));
    m.rodar(100);
    expect(m.saida).toBe('A');
    while (m.voltar());
    expect(m.pc).toBe(0);
    expect(m.palavra(0x200)).toBe(3);
    expect(m.reg[6]).toBe(0);
    expect(m.saida).toBe('');
  });
});

describe('preparação e conferência', () => {
  it('lê a preparação', () => {
    expect(lerPreparacao('a0 = 5\nvetor = 1, 2, 0x10\nmsg = "oi"\nsw = 0b11\nentrada = "1\\n2"')).toEqual({
      registradores: [[10, 5]], rotulos: [['vetor', [1, 2, 16]], ['msg', 'oi']], sw: 3, entrada: '1\n2',
    });
    expect(lerPreparacao('a0 5')).toMatch(/nome = valor/);
  });

  it('aplica e descreve o estado', () => {
    const codigo = 'la t0, v\nlw a0, 0(t0)\nlw t1, 4(t0)\nadd a0, a0, t1\nla t0, s\nsw a0, 0(t0)\n.data\nv: .word 1, 2\ns: .word 0\nmsg: .string "ab"';
    const m = roda(codigo, 'v = 10 20');
    const itens = lerConferir('a0 s v:2 msg:texto leds saida');
    expect(Array.isArray(itens) && descreverEstado(m, itens)).toEqual(['a0 = 30', 's = 30', 'v = 10 20', 'msg = "ab"', 'leds = 0b0000000000', 'saída = ""']);
    expect(executarRiscv(riscv, codigo, '', 'w = 1').r.stderr).toMatch(/rótulo "w" não existe/);
  });
});
