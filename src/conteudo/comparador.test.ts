import { describe, expect, it } from 'vitest';
import { compararSaida, normalizarSaida } from './comparador';

describe('normalizarSaida', () => {
  it('tira espaços no fim das linhas e quebras de linha finais', () => {
    expect(normalizarSaida('a  \nb\t\n\n\n')).toBe('a\nb');
  });
  it('trata \\r\\n e \\r como \\n', () => {
    expect(normalizarSaida('a\r\nb\rc\r\n')).toBe('a\nb\nc');
  });
  it('mantém espaços no começo e no meio da linha', () => {
    expect(normalizarSaida('  a  b  ')).toBe('  a  b');
  });
  it('mantém linhas vazias no meio', () => {
    expect(normalizarSaida('a\n\nb\n')).toBe('a\n\nb');
  });
});

describe('compararSaida', () => {
  it('aceita diferença só de quebra de linha final', () => {
    expect(compararSaida('42', '42\n')).toEqual({ iguais: true });
    expect(compararSaida('42\n', '42')).toEqual({ iguais: true });
    expect(compararSaida('1\n2\n', '1\n2\n\n\n')).toEqual({ iguais: true });
  });
  it('aceita espaços no fim das linhas', () => {
    expect(compararSaida('1 2 3', '1 2 3 \n')).toEqual({ iguais: true });
    expect(compararSaida('a\nb', 'a   \r\nb   ')).toEqual({ iguais: true });
  });
  it('saídas vazias são iguais', () => {
    expect(compararSaida('', '\n\n')).toEqual({ iguais: true });
  });
  it('aponta a primeira linha diferente', () => {
    expect(compararSaida('1\n2\n3', '1\n5\n3')).toEqual({
      iguais: false, diferenca: { linha: 2, esperado: '2', obtido: '5' },
    });
  });
  it('não ignora espaços no começo nem no meio da linha', () => {
    const r = compararSaida('a b', 'a  b');
    expect(r.iguais).toBe(false);
    if (!r.iguais) expect(r.diferenca.dica).toMatch(/espaços/);
    expect(compararSaida('x', ' x').iguais).toBe(false);
  });
  it('não ignora linhas vazias no começo', () => {
    expect(compararSaida('x', '\nx').iguais).toBe(false);
  });
  it('diferencia maiúsculas e explica', () => {
    const r = compararSaida('Sim', 'sim');
    expect(r.iguais).toBe(false);
    if (!r.iguais) expect(r.diferenca.dica).toMatch(/maiúsculas/);
  });
  it('detecta linhas a mais e a menos', () => {
    const mais = compararSaida('1', '1\n2');
    expect(mais).toMatchObject({ iguais: false, diferenca: { linha: 2, esperado: null, obtido: '2' } });
    const menos = compararSaida('1\n2', '1');
    expect(menos).toMatchObject({ iguais: false, diferenca: { linha: 2, esperado: '2', obtido: null } });
  });
  it('saída vazia quando esperava algo', () => {
    expect(compararSaida('oi', '')).toMatchObject({ iguais: false, diferenca: { linha: 1, esperado: 'oi', obtido: null } });
  });
  it('sugere conferir o separador decimal', () => {
    const r = compararSaida('3.50', '3,50');
    expect(r.iguais).toBe(false);
    if (!r.iguais) expect(r.diferenca.dica).toMatch(/decimal/);
  });
});
