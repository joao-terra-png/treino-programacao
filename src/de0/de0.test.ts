import { describe, expect, it } from 'vitest';
import { codigoDoProjeto, lerCodigoDoProjeto } from './link';
import { descreverEntradas, resultadoDosVetores, vetoresVisiveis, type Vetor } from './correcao';
import { qsfDoProjeto } from './lab';
import { avisosDoProcessador, hexDaMemoria, projetoDoProcessador } from './processador';

describe('link do simulador DE0-CV', () => {
  it('ida e volta com acentos e vários arquivos', async () => {
    const f = { 'top.sv': 'module top(); // ação\nendmodule\n', 'dados.hex': '00\nff\n' };
    const codigo = await codigoDoProjeto('Exercício', f);
    expect(codigo[0]).toBe('z');
    expect(await lerCodigoDoProjeto(codigo)).toEqual({ v: 1, n: 'Exercício', f });
  });
});

describe('correção por vetores', () => {
  const vetores: Vetor[] = [
    { entradas: { SW: 5, KEY: 0b1110 }, ciclos: 3, esperado: { LEDR: 5 } },
    { esperado: { LEDR: 1 } },
    { esperado: { LEDR: 2 }, oculto: true },
  ];

  it('Testar roda só os visíveis (o começo da lista)', () => {
    expect(vetoresVisiveis(vetores)).toHaveLength(2);
  });

  it('descreve as entradas em português', () => {
    expect(descreverEntradas(vetores[0]!)).toBe('SW = 0000000101, KEY0 apertado, 3 ciclos de clock');
    expect(descreverEntradas(vetores[1]!)).toBe('sem clock');
  });

  it('um caso por vetor; falha vira resposta errada', () => {
    const obtido = (LEDR: number) => ({ ciclos: 0, LEDR, HEX: [] });
    const r = resultadoDosVetores(vetores, { ok: true, resultados: [
      { indice: 0, passou: true, falhas: [], obtido: obtido(5) },
      { indice: 1, passou: false, falhas: ['LEDR: esperado 1, obtido 0.'], obtido: obtido(0) },
      { indice: 2, passou: true, falhas: [], obtido: obtido(2) },
    ] });
    expect(r.veredito).toBe('resposta_errada');
    expect(r.casos.map((c) => c.veredito)).toEqual(['aceito', 'resposta_errada', 'aceito']);
    expect(r.casos[2]!.oculto).toBe(true);
    expect(r.casos[1]!.stderr).toContain('esperado 1');
  });
});

describe('exportar para o lab', () => {
  it('o qsf lista os .sv, mas não os testbenches nem os .hex', () => {
    const qsf = qsfDoProjeto(['top.sv', 'dec7seg.v', 'tb_top.sv', 'dados.hex']);
    expect(qsf).toContain('TOP_LEVEL_ENTITY top');
    expect(qsf).toContain('SYSTEMVERILOG_FILE top.sv');
    expect(qsf).toContain('VERILOG_FILE dec7seg.v');
    expect(qsf).not.toContain('tb_top.sv');
    expect(qsf).not.toContain('dados.hex');
    expect(qsf).toContain('PIN_');
  });
});

describe('processador da placa', () => {
  const mem = new Uint8Array(0x400);
  mem.set([0x13, 0x05, 0x10, 0x00], 0); // addi a0, zero, 1
  mem.set([0x33, 0x05, 0xb5, 0x02], 4); // mul a0, a0, a1
  mem.set([0x73, 0, 0, 0], 8); // ecall
  mem.set([0x78, 0x56, 0x34, 0x12], 0x200); // .data

  it('o .hex vai até a última palavra que não é zero, uma palavra por linha', () => {
    const linhas = hexDaMemoria(mem).trim().split('\n');
    expect(linhas).toHaveLength(0x200 / 4 + 1);
    expect(linhas[0]).toBe('00100513');
    expect(linhas.at(-1)).toBe('12345678');
    expect(hexDaMemoria(new Uint8Array(16))).toBe('00000000\n');
  });

  it('avisa da extensão M e das ecalls', () => {
    const avisos = avisosDoProcessador({ mem, fimTexto: 12, fimDados: 0x204 });
    expect(avisos).toHaveLength(2);
    expect(avisosDoProcessador({ mem, fimTexto: 4, fimDados: 0x204 })).toEqual([]);
  });

  it('põe o fim do código no top.sv', () => {
    const top = "  localparam logic [31:0] FIM = 32'h00000200;   // trocado\n";
    const f = projetoDoProcessador({ top, riscv: 'r', dec7seg: 'd' }, { mem, fimTexto: 12, fimDados: 0x204 }, 'li a0, 1');
    expect(f['top.sv']).toContain("FIM = 32'h0000000c;");
    expect(Object.keys(f).sort()).toEqual(['dec7seg.sv', 'programa.asm', 'riscv.hex', 'riscv.sv', 'top.sv']);
  });
});
