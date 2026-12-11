import { describe, expect, it } from 'vitest';
import { binario, bytesNaMemoria, cabe, comSinal, float32, float32DaPalavra, lerInteiro, mantissa, semSinal, utf8 } from './representacao';

describe('representação de dados', () => {
  it('lê inteiros em várias bases', () => {
    expect([lerInteiro('42'), lerInteiro('-5'), lerInteiro('0x2A'), lerInteiro('0b101010'), lerInteiro('0o52'), lerInteiro('abc')])
      .toEqual([42, -5, 42, 42, 42, null]);
  });

  it('complemento de dois', () => {
    expect(semSinal(-1, 8)).toBe(255);
    expect(comSinal(200, 8)).toBe(-56);
    expect(comSinal(-1, 32)).toBe(-1);
    expect(semSinal(-1, 32)).toBe(0xffffffff);
    expect(binario(-6, 8)).toBe('1111 1010');
    expect([cabe(255, 8), cabe(256, 8), cabe(-128, 8), cabe(-129, 8)]).toEqual([true, false, true, false]);
  });

  it('IEEE 754', () => {
    const f = float32(-6.25); // -1,1001 × 2²
    expect(f.palavra).toBe(0xc0c80000);
    expect([f.sinal, f.expoente, f.expoenteReal, f.tipo]).toEqual([1, 129, 2, 'normal']);
    expect(mantissa(f)).toBe('1,1001');
    expect(float32(0.1).valor).toBeCloseTo(0.1, 7);
    expect(float32(0.1).valor).not.toBe(0.1);
    expect(float32DaPalavra(0x7f800000).tipo).toBe('infinito');
    expect(float32DaPalavra(0x7fc00000).tipo).toBe('NaN');
    expect(float32DaPalavra(1).tipo).toBe('subnormal');
    expect(float32(0).tipo).toBe('zero');
  });

  it('UTF-8 e endianness', () => {
    expect(utf8('Aé€').map((c) => c.bytes)).toEqual([[0x41], [0xc3, 0xa9], [0xe2, 0x82, 0xac]]);
    expect(bytesNaMemoria(0x12345678, 'little')).toEqual([0x78, 0x56, 0x34, 0x12]);
    expect(bytesNaMemoria(0x12345678, 'big')).toEqual([0x12, 0x34, 0x56, 0x78]);
  });
});
