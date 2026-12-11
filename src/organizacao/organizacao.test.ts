import { describe, expect, it } from 'vitest';
import { riscv } from '../riscv/index';
import { Maquina } from '../riscv/cpu';
import { lerDoCodigo, rastrear } from './rastro';
import { ciclosMulticiclo, simularPipeline, type OpcoesPipeline } from './pipeline';
import { bitsDoEndereco, lerAcessos, simularCache, validarCache, type ConfigCache } from './cache';
import { datapath } from './datapath';
import { amdahl, cpiMedio, lerMix, limiteAmdahl, tempoCpu, tempoLegivel } from './desempenho';
import { compararResposta, respostasSimulacao } from './perguntas';
import { corrigirRiscv } from '../riscv/correcao';

const pipe = (codigo: string, o: Partial<OpcoesPipeline> = {}) => {
  const r = rastrear(riscv, codigo);
  if (r.erro) throw new Error(r.erro);
  return simularPipeline(r.instrucoes, { forwarding: true, predicao: 'nao-tomado', ...o }, lerDoCodigo(riscv, r.montagem!));
};

describe('rastro', () => {
  it('guarda classe, registradores, desvios e acessos à memória (sem a E/S)', () => {
    const r = rastrear(riscv, `.text
  la t0, x
  lw t1, 0(t0)
  sw t1, 4(t0)
  li t2, 0x104
  sw t1, 0(t2)
  beq t1, t1, fim
  nop
fim:
.data
x: .word 7, 0`);
    expect(r.erro).toBeUndefined();
    const lw = r.instrucoes.find((i) => i.classe === 'load')!;
    expect(lw.mem).toEqual({ endereco: 0x200, bytes: 4, escrita: false });
    expect(lw.escreve).toBe(6);
    const stores = r.instrucoes.filter((i) => i.classe === 'store');
    expect(stores[0]!.mem).toEqual({ endereco: 0x204, bytes: 4, escrita: true });
    expect(stores[1]!.mem).toBeUndefined(); // LEDs: E/S mapeada, fora da cache
    const beq = r.instrucoes.find((i) => i.classe === 'desvio')!;
    expect(beq.tomado).toBe(true);
    expect(r.instrucoes.at(-1)!.classe).toBe('desvio'); // o nop foi pulado
  });

  it('erro de montagem e laço infinito', () => {
    expect(rastrear(riscv, 'addd t0, t0, t0').erro).toMatch(/linha 1/);
    expect(rastrear(riscv, 'a: addi t0, t0, 1\n j a', 50).truncado).toBe(true);
  });
});

describe('pipeline de 5 estágios', () => {
  it('sem dependências: n + 4 ciclos', () => {
    const p = pipe('li t0, 1\nli t1, 2\nli t2, 3\nli t3, 4\nli t4, 5');
    expect(p.ciclos).toBe(9);
    expect(p.bolhasDados).toBe(0);
    expect(p.linhas[2]!.inicio).toBe(3);
    expect(p.linhas[2]!.celulas.map((c) => c.estagio)).toEqual(['IF', 'ID', 'EX', 'MEM', 'WB']);
  });

  it('dependência da ULA: 2 bolhas sem forwarding, nenhuma com', () => {
    const codigo = 'li t0, 1\nadd t1, t0, t0';
    const sem = pipe(codigo, { forwarding: false });
    expect(sem.bolhasDados).toBe(2);
    expect(sem.ciclos).toBe(8);
    expect(sem.linhas[1]!.celulas.map((c) => c.estagio)).toEqual(['IF', 'ID', 'ID', 'ID', 'EX', 'MEM', 'WB']);
    expect(sem.linhas[1]!.motivo).toMatch(/t0/);
    const com = pipe(codigo);
    expect(com.bolhasDados).toBe(0);
    expect(com.adiantamentos).toEqual([{ de: 0, para: 1, reg: 5, caminho: 'EX/MEM → EX' }]);
  });

  it('load seguido do uso: 1 bolha mesmo com forwarding (MEM/WB → EX)', () => {
    const p = pipe('la t0, x\nlw t1, 0(t0)\naddi t2, t1, 1\n.data\nx: .word 5');
    expect(p.bolhasDados).toBe(1);
    expect(p.adiantamentos.at(-1)).toMatchObject({ de: 1, para: 2, caminho: 'MEM/WB → EX' });
    // A instrução depois do load-use também espera no IF.
    expect(pipe('la t0, x\nlw t1, 0(t0)\naddi t2, t1, 1\nli t3, 0\n.data\nx: .word 5').ciclos).toBe(9);
  });

  it('desvios: esperar custa 2 ciclos sempre; prever "não tomado" só quando toma', () => {
    const codigo = 'li t0, 1\nbeqz t0, fora\nbnez t0, fora\nnop\nfora: nop';
    const parar = pipe(codigo, { predicao: 'parar' });
    expect(parar.bolhasControle).toBe(4);
    expect(parar.descartadas).toBe(0);
    const nt = pipe(codigo, { predicao: 'nao-tomado' });
    expect(nt.bolhasControle).toBe(2);
    expect(nt.descartadas).toBe(2);
    const descartadas = nt.linhas.filter((l) => l.descartada).map((l) => l.texto);
    expect(descartadas).toEqual(['nop', 'nop']);
    expect(nt.ciclos).toBe(4 + 4 + 2);
  });

  it('predição dinâmica num laço: erra na primeira volta e na saída', () => {
    const laco = 'li t0, 0\nli t1, 4\nlaco: addi t0, t0, 1\nblt t0, t1, laco';
    expect(pipe(laco, { predicao: 'nao-tomado' }).previsoesErradas).toBe(3);
    expect(pipe(laco, { predicao: '1-bit' }).previsoesErradas).toBe(2);
    expect(pipe(laco, { predicao: '2-bits' }).previsoesErradas).toBe(2);
    // Laço dentro de laço: o de 2 bits não erra a volta de dentro ao recomeçar.
    const aninhado = `li s0, 3
fora: li t0, 0
dentro: addi t0, t0, 1
  li t1, 3
  blt t0, t1, dentro
  addi s0, s0, -1
  bnez s0, fora`;
    const um = pipe(aninhado, { predicao: '1-bit' }).previsoesErradas;
    const dois = pipe(aninhado, { predicao: '2-bits' }).previsoesErradas;
    expect(dois).toBeLessThan(um);
  });

  it('multiciclo: 5 ciclos no lw, 4 no tipo R, 3 no desvio', () => {
    const r = rastrear(riscv, 'la t0, x\nlw t1, 0(t0)\nadd t2, t1, t1\nbeqz t2, f\nf:\n.data\nx: .word 1');
    // la de um rótulo abaixo de 0x800 vira um addi só
    expect(ciclosMulticiclo(r.instrucoes)).toBe(4 + 5 + 4 + 3);
  });
});

describe('datapath monociclo', () => {
  it('resultado e próximo PC batem com a CPU instrução por instrução', () => {
    const codigo = `.text
  li a0, -7
  li a1, 3
  add a2, a0, a1
  sub a3, a0, a1
  slli a4, a1, 4
  srai a5, a0, 1
  sltu a6, a0, a1
  mul a7, a0, a1
  la t0, v
  lw t1, 4(t0)
  lb t2, 0(t0)
  sw a2, 8(t0)
  lui t3, 0x12345
  auipc t4, 1
  blt a0, a1, pula
  nop
pula:
  bge a0, a1, nunca
  jal ra, f
  j fim
f: ret
nunca: nop
fim:
.data
v: .word 0xffffff80, 42, 0`;
    const m = riscv.montar(codigo);
    const maq = new Maquina(m, '', false);
    let n = 0;
    while (!maq.parada && maq.pc < m.fimTexto && n < 100) {
      const dp = datapath(maq.palavra(maq.pc), maq.pc, (r) => maq.reg[r]!, (a, b, s) => maq.ler(a, b, s));
      expect(dp.invalida).toBeUndefined();
      const rd = dp.valores.rd;
      const p = maq.passo();
      if (p) break;
      expect(maq.pc).toBe(dp.valores.pcprox);
      if (dp.sinais.RegWrite && rd) expect(maq.reg[rd]).toBe(dp.valores.resultado);
      n++;
    }
    expect(n).toBeGreaterThan(18);
  });

  it('sinais do lw, sw e beq', () => {
    const m = riscv.montar('lw t0, 8(sp)\nsw t0, 4(sp)\nbeq t0, t1, x\nx:');
    const lerReg = () => 0x100;
    const dp = (pc: number) => datapath(new Maquina(m).palavra(pc), pc, lerReg, () => 99);
    expect(dp(0).sinais).toMatchObject({ RegWrite: 1, ImmSrc: 'I', ALUSrc: 1, MemWrite: 0, ResultSrc: 'Memória', Branch: 0 });
    expect(dp(0).valores.endereco).toBe(0x108);
    expect(dp(0).ativos).toContain('memdados');
    expect(dp(4).sinais).toMatchObject({ RegWrite: 0, ImmSrc: 'S', MemWrite: 1 });
    expect(dp(4).ativos).toContain('wd');
    expect(dp(8).sinais).toMatchObject({ Branch: 1, ImmSrc: 'B', ALUSrc: 0, PCSrc: 'PC+imm' });
  });
});

describe('cache', () => {
  const cfg = (c: Partial<ConfigCache>): ConfigCache => ({ tamanho: 64, bloco: 16, vias: 1, substituicao: 'LRU', escrita: 'write-back', ...c });
  const hm = (c: Partial<ConfigCache>, ends: number[]) => simularCache(cfg(c), ends.map((endereco) => ({ endereco, escrita: false })))
    .acessos.map((a) => (a.acerto ? 'H' : 'M')).join('');

  it('bits do endereço e validação', () => {
    expect(bitsDoEndereco(cfg({}))).toEqual({ tag: 26, indice: 2, deslocamento: 4, conjuntos: 4 });
    expect(bitsDoEndereco(cfg({ vias: 4 })).indice).toBe(0);
    expect(validarCache(cfg({ bloco: 12 }))).toMatch(/potências/);
    expect(validarCache(cfg({ vias: 8 }))).toMatch(/no máximo 4/);
  });

  it('mapeamento direto: conflito entre 0 e 64; a totalmente associativa guarda os dois', () => {
    const ends = [0, 4, 16, 64, 0];
    expect(hm({}, ends)).toBe('MHMMM');
    const r = simularCache(cfg({}), ends.map((endereco) => ({ endereco, escrita: false })));
    expect(r.acessos.map((a) => a.falha ?? '-')).toEqual(['compulsória', '-', 'compulsória', 'compulsória', 'conflito']);
    expect(r.acessos[3]).toMatchObject({ conjunto: 0, tag: 1, saiu: { tag: 0, suja: false } });
    expect(hm({ vias: 4 }, ends)).toBe('MHMMH');
  });

  it('LRU × FIFO', () => {
    const ends = [0, 16, 0, 32, 0]; // blocos A B A C A numa cache de 2 blocos
    expect(hm({ tamanho: 32, vias: 2 }, ends)).toBe('MMHMH');
    expect(hm({ tamanho: 32, vias: 2, substituicao: 'FIFO' }, ends)).toBe('MMHMM');
  });

  it('capacidade: um laço maior que a cache', () => {
    const r = simularCache(cfg({ tamanho: 32, vias: 2 }), [0, 16, 32, 0].map((endereco) => ({ endereco, escrita: false })));
    expect(r.acessos[3]!.falha).toBe('capacidade');
  });

  it('write-back × write-through', () => {
    const acessos = [{ endereco: 0, escrita: true }, { endereco: 4, escrita: true }, { endereco: 64, escrita: false }, { endereco: 128, escrita: true }];
    const wb = simularCache(cfg({}), acessos);
    expect(wb.acessos.map((a) => (a.acerto ? 'H' : 'M')).join('')).toBe('MHMM');
    expect(wb.escritasMemoria).toBe(1); // o bloco 0, sujo, sai quando o 64 chega
    expect(wb.sujosNoFim).toBe(1);
    expect(wb.blocosLidos).toBe(3);
    const wt = simularCache(cfg({ escrita: 'write-through' }), acessos);
    expect(wt.escritasMemoria).toBe(3);
    expect(wt.acessos[3]!.via).toBeNull(); // falha de escrita sem alocar
    expect(wt.blocosLidos).toBe(1); // só o 64 (leitura) é trazido
  });

  it('lê a sequência de endereços', () => {
    expect(lerAcessos('0x10 4, E:0x20 l:8 0b100')).toEqual([
      { endereco: 16, escrita: false }, { endereco: 4, escrita: false }, { endereco: 32, escrita: true },
      { endereco: 8, escrita: false }, { endereco: 4, escrita: false },
    ]);
    expect(lerAcessos('0x10 abc')).toMatch(/"abc"/);
  });
});

describe('desempenho', () => {
  it('tempo de CPU, CPI médio e Amdahl', () => {
    expect(tempoCpu(1e9, 2, 2e9)).toBe(1);
    expect(cpiMedio([{ nome: 'alu', peso: 0.5, cpi: 1 }, { nome: 'load', peso: 0.5, cpi: 3 }])).toBe(2);
    expect(amdahl(0.5, 2)).toBeCloseTo(4 / 3);
    expect(limiteAmdahl(0.9)).toBeCloseTo(10);
    expect(lerMix('alu 50% 1, load 20% 5; desvio 30% 3')).toEqual([
      { nome: 'alu', peso: 0.5, cpi: 1 }, { nome: 'load', peso: 0.2, cpi: 5 }, { nome: 'desvio', peso: 0.3, cpi: 3 },
    ]);
    expect(lerMix('alu 50%')).toMatch(/formato/);
    expect(tempoLegivel(0.00023)).toBe('230 µs');
  });
});

describe('correção "simulacao"', () => {
  it('compara números com tolerância e acerto/falha com sinônimos', () => {
    expect(compararResposta(['1.4285714'], '1,43')).toBe(true);
    expect(compararResposta(['1.4285714'], '1,5')).toBe(false);
    expect(compararResposta(['H', 'M', 'M'], 'hit miss falha')).toBe(true);
    expect(compararResposta(['H', 'M'], 'H,M')).toBe(true);
    expect(compararResposta(['50'], '50%')).toBe(true);
    expect(compararResposta(['12'], '0xc')).toBe(true);
    expect(compararResposta(['Memória'], 'memoria')).toBe(true);
    expect(compararResposta(['1', '0'], '1')).toBe(false);
  });

  it('calcula as respostas de cada simulador', () => {
    const r = respostasSimulacao({
      simulador: 'pipeline', entrada: 'li t0, 1\nadd t1, t0, t0', opcoes: { forwarding: false },
      perguntas: [{ campo: 'ciclos' }, { campo: 'bolhas' }, { campo: 'EX 2' }],
    }, riscv);
    expect(r).toEqual({ certas: [['8'], ['2'], ['6']], rotulos: ['ciclos', 'bolhas', 'EX 2'] });
    const c = respostasSimulacao({
      simulador: 'cache', entrada: '0 4 16 64 0', opcoes: { tamanho: 64, bloco: 16, vias: 1 },
      perguntas: [{ campo: 'resultados' }, { campo: 'taxa-acertos' }, { campo: 'bits' }, { campo: 'tags' }],
    }, riscv);
    expect(c).toEqual({ certas: [['M', 'H', 'M', 'M', 'M'], ['20'], ['26', '2', '4'], ['0x0', '0x0', '-', '-']], rotulos: expect.any(Array) });
    const d = respostasSimulacao({ simulador: 'datapath', entrada: 'li t0, 0x200\nsw t0, 4(t0)', perguntas: [{ campo: 'MemWrite' }, { campo: 'endereco' }, { campo: 'sinais' }] }, riscv);
    expect(d).toMatchObject({ certas: [['1'], ['516'], ['0', 'S', '1', 'add', '1', '—', '0', '0', 'PC+4']] });
    const p = respostasSimulacao({ simulador: 'desempenho', opcoes: { mix: 'alu 50% 1, load 50% 3', instrucoes: 1e6, frequencia: 1e9, unidade: 'ms', fracao: 0.8, fator: 4 },
      perguntas: [{ campo: 'cpi' }, { campo: 'tempo' }, { campo: 'speedup' }] }, riscv);
    expect(p).toMatchObject({ certas: [['2'], ['2'], ['2.5']] });
    expect(respostasSimulacao({ simulador: 'cache', entrada: '0', perguntas: [{ campo: 'xyz' }] }, riscv)).toMatchObject({ erro: expect.stringMatching(/xyz/) });
  });
});

describe('conferir "bolhas" (riscv)', () => {
  const dados = '\n.data\nv: .word 21, 50';
  const ex = { conferir: 'a0 a1 bolhas', variacoes: ['v = 7 -3'] };
  const comBolhas = `.text\n la t0, v\n lw t1, 0(t0)\n add a0, t1, t1\n lw t2, 4(t0)\n add a1, t2, t2${dados}`;
  const reordenado = `.text\n la t0, v\n lw t1, 0(t0)\n lw t2, 4(t0)\n add a0, t1, t1\n add a1, t2, t2${dados}`;
  it('aceita o programa sem bolhas e recusa o mesmo resultado com bolhas', () => {
    const ref = { ...ex, solucao: { riscv: reordenado } };
    expect(corrigirRiscv(ref as never, reordenado, riscv, true).veredito).toBe('aceito');
    const r = corrigirRiscv(ref as never, comBolhas, riscv, true);
    expect(r.veredito).not.toBe('aceito');
    expect(r.casos[0]!.obtido).toContain('bolhas no pipeline = 2');
  });
});
