// Teste do processador da placa (src/de0/soc) contra a CPU do site (src/riscv/cpu.ts), passo a passo: o processador
// faz uma instrução por ciclo depois de 2 ciclos de partida, então depois de 2 + k ciclos os LEDs e os displays têm de
// ser os da CPU depois de k instruções. O validador roda os vetores no simulador DE0-CV.
import { Maquina, type Parada } from '../riscv/cpu.ts';
import type { Ferramentas } from '../riscv/montador.ts';
import type { Vetor } from './correcao.ts';
import { avisosDoProcessador, projetoDoProcessador, type FontesSoc } from './processador.ts';

export interface ProgramaTeste { nome: string; fonte: string; SW?: number; KEY?: number }

export const PROGRAMAS_TESTE: ProgramaTeste[] = [
  {
    nome: 'aritmética e lógica',
    fonte: `
.text
main:
  li   a0, 0x104
  li   a1, 0x108
  li   t0, 1234
  li   t1, -77
  add  t2, t0, t1
  sw   t2, 0(a0)
  sub  t3, t0, t1
  sw   t3, 0(a1)
  xor  t4, t0, t1
  or   t5, t0, t1
  and  t6, t0, t1
  sw   t4, 0(a0)
  sw   t5, 0(a1)
  sw   t6, 0(a0)
  slt  s0, t1, t0
  sltu s1, t1, t0
  slti s2, t1, -76
  sltiu s3, t0, 2000
  add  s4, s0, s1
  add  s4, s4, s2
  add  s4, s4, s3
  sw   s4, 0(a0)
  sll  s5, t0, s4
  sw   s5, 0(a1)
  srl  s6, t1, s4
  sw   s6, 0(a1)
  sra  s7, t1, s4
  sw   s7, 0(a1)
  slli s8, t1, 7
  srli s9, t1, 9
  srai s10, t1, 2
  sw   s8, 0(a1)
  sw   s9, 0(a1)
  sw   s10, 0(a1)
  lui  s11, 0xABCDE
  sw   s11, 0(a1)
  srli s11, s11, 12
  sw   s11, 0(a1)
  auipc a2, 1
  sw   a2, 0(a1)
  xori a3, t0, -1
  ori  a4, t0, 0x7f0
  andi a5, t1, 0x3c3
  sw   a3, 0(a0)
  sw   a4, 0(a0)
  sw   a5, 0(a1)
  sub  a6, t1, t0
  sw   a6, 0(a1)
  sw   sp, 0(a1)
  sw   gp, 0(a0)
`,
  },
  {
    nome: 'memória, bytes e laços',
    fonte: `
.data
vetor: .word 7, -3, 12, 40, 1, 9, -20, 5
bytes: .byte 0x81, 0x7f, 0xff, 0x10
meias: .half 0x8001, 0x1234
copia: .space 16
texto: .string "Placa!"
.text
main:
  li   a0, 0x104
  li   a1, 0x108
  la   t0, vetor
  li   t1, 8
  li   t2, 0
soma:
  lw   t3, 0(t0)
  add  t2, t2, t3
  addi t0, t0, 4
  addi t1, t1, -1
  sw   t2, 0(a1)
  bne  t1, zero, soma
  la   t0, bytes
  lb   t3, 0(t0)
  lbu  t4, 0(t0)
  lb   t5, 1(t0)
  lbu  t6, 2(t0)
  sw   t3, 0(a1)
  sw   t4, 0(a0)
  sw   t5, 0(a1)
  sw   t6, 0(a0)
  la   t0, meias
  lh   t3, 0(t0)
  lhu  t4, 0(t0)
  lh   t5, 2(t0)
  sw   t3, 0(a1)
  sw   t4, 0(a1)
  sw   t5, 0(a1)
  la   t0, texto
  la   t1, copia
copiar:
  lbu  t2, 0(t0)
  sb   t2, 0(t1)
  sw   t2, 0(a0)
  addi t0, t0, 1
  addi t1, t1, 1
  bne  t2, zero, copiar
  la   t1, copia
  lw   t2, 0(t1)
  sw   t2, 0(a1)
  lw   t2, 4(t1)
  sw   t2, 0(a1)
  li   t3, 0x5a5a
  sh   t3, 2(t1)
  sb   t3, 1(t1)
  lw   t2, 0(t1)
  sw   t2, 0(a1)
  lhu  t2, 2(t1)
  sw   t2, 0(a0)
`,
  },
  {
    nome: 'funções, pilha e recursão',
    fonte: `
.text
main:
  li   a0, 12
  jal  ra, fib
  li   t0, 0x108
  sw   a0, 0(t0)
  li   a0, 5
  li   a1, 7
  jal  ra, multiplica
  li   t0, 0x104
  sw   a0, 0(t0)
  li   a7, 10
  ecall
  li   t0, 0x104
  sw   zero, 0(t0)     # não roda: o ecall 10 parou o programa

# fib(n) recursivo
fib:
  li   t0, 2
  blt  a0, t0, fib_fim
  addi sp, sp, -12
  sw   ra, 8(sp)
  sw   s0, 4(sp)
  sw   a0, 0(sp)
  addi a0, a0, -1
  jal  ra, fib
  mv   s0, a0
  lw   a0, 0(sp)
  addi a0, a0, -2
  jal  ra, fib
  add  a0, a0, s0
  lw   s0, 4(sp)
  lw   ra, 8(sp)
  addi sp, sp, 12
fib_fim:
  ret

# a0 * a1 por somas (o processador não tem mul)
multiplica:
  mv   t0, a0
  li   a0, 0
mult_laco:
  beq  a1, zero, mult_fim
  add  a0, a0, t0
  addi a1, a1, -1
  j    mult_laco
mult_fim:
  jalr zero, 0(ra)
`,
  },
  {
    nome: 'chaves, botões e desvios',
    SW: 0x2a5,
    KEY: 0b1010,
    fonte: `
.text
main:
  li   a0, 0x104
  li   a1, 0x108
  li   t0, 0x120
  lw   s0, 0(t0)       # SW
  li   t0, 0x110
  lw   s1, 0(t0)       # KEY
  sw   s0, 0(a0)
  slli t1, s1, 12
  or   t1, t1, s0
  sw   t1, 0(a1)
  li   t2, 0
  li   t3, -5
  li   t4, 5
  blt  t3, t4, um
  addi t2, t2, 100
um:
  addi t2, t2, 1
  bge  t3, t4, dois
  addi t2, t2, 2
dois:
  bltu t3, t4, tres
  addi t2, t2, 4
tres:
  bgeu t3, t4, quatro
  addi t2, t2, 200
quatro:
  beq  t4, t4, cinco
  addi t2, t2, 300
cinco:
  bne  t4, t4, seis
  addi t2, t2, 8
seis:
  sw   t2, 0(a0)
  andi t5, s1, 1
  beq  t5, zero, apertado
  li   t6, 0x111
  j    mostra
apertado:
  li   t6, 0x222
mostra:
  sw   t6, 0(a1)
fim:
  j    fim
`,
  },
];

export const hexDaCpu = (hex: number) => (hex >>> 0).toString(16).padStart(6, '0').toUpperCase();

/** Os arquivos do projeto e os vetores de comparação (um por instrução até `max`, e um bem depois do fim). */
export function casoDoProcessador(f: Ferramentas, fontes: FontesSoc, p: ProgramaTeste, max = 400):
  { arquivos: Record<string, string>; vetores: Vetor[]; avisos: string[] } {
  const m = f.montar(p.fonte);
  if (m.erros.length) throw new Error(`${p.nome}: ${m.erros.map((e) => `linha ${e.linha}: ${e.mensagem}`).join('; ')}`);
  const cpu = new Maquina(m, '');
  if (p.SW !== undefined) cpu.sw = p.SW;
  if (p.KEY !== undefined) cpu.key = p.KEY;
  const entradas = { ...(p.SW !== undefined ? { SW: p.SW } : {}), ...(p.KEY !== undefined ? { KEY: p.KEY } : {}) };
  const vetores: Vetor[] = [];
  const estado = (nome: string, ciclos: number): Vetor =>
    ({ nome, ciclos, esperado: { LEDR: cpu.leds, HEX: hexDaCpu(cpu.hex) } });
  vetores.push({ ...estado('partida', 2), entradas });
  let parada: Parada | null = null;
  for (let k = 1; k <= max && !parada; k++) {
    parada = cpu.passo();
    vetores.push(estado(`instrução ${k}`, 1));
  }
  // O resto do programa de uma vez: o processador gasta um ciclo por instrução e depois fica parado.
  let resto = 0;
  while (!parada && resto < 200_000) { parada = cpu.passo(); resto++; }
  if (!parada) throw new Error(`${p.nome}: o programa não terminou`);
  if (parada.tipo === 'erro') throw new Error(`${p.nome}: a CPU do site parou com erro: ${parada.mensagem}`);
  vetores.push(estado('fim do programa', resto + 50));
  return { arquivos: projetoDoProcessador(fontes, m, p.fonte), vetores, avisos: avisosDoProcessador(m) };
}
