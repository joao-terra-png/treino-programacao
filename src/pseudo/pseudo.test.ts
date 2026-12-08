import { describe, expect, it } from 'vitest';
import { executarPseudo } from './index';
import { rastrear } from './execucao';
import { analisarExpressao } from './sintaxe';

/** Monta um programa com as declarações e o corpo dados. */
const prog = (vars: string, corpo: string, extra = '') => `algoritmo "t"\nvar\n${vars}\n${extra}\ninicio\n${corpo}\nfimalgoritmo`;
const rodar = (codigo: string, entrada = '') => executarPseudo(codigo, entrada, { limitePassos: 100_000 });

describe('pseudocódigo: execução', () => {
  it('aritmética com inteiros e reais', () => {
    const r = rodar(prog('x: inteiro', 'escreval(7 / 2, " ", 7 div 2, " ", 7 mod 2, " ", 2 ^ 10, " ", -7 div 2, " ", 1 + 2 * 3, " ", (1 + 2) * 3, " ", 10 / 5)'));
    expect(r.stdout).toBe('3.5 3 1 1024 -3 7 9 2.0\n');
  });

  it('textos, lógicos, comparações e formatação', () => {
    const r = rodar(prog('a: real', 'a <- 2 / 3\nescreval("a" + "b", " ", verdadeiro e nao falso, " ", 3 <> 4, " ", "abc" < "abd", " ", a:6:2, "|", 5:4)'));
    expect(r.stdout).toBe('ab verdadeiro verdadeiro verdadeiro   0.67|   5\n');
  });

  it('leia: números por espaço ou linha, textos pela linha inteira', () => {
    const r = rodar(prog('a, b: inteiro\nx: real\nnome: caractere\nok: logico', 'leia(a, b)\nleia(x)\nleia(nome)\nleia(ok)\nescreval(a + b, " ", x, " ", nome, " ", ok)'), '3 4\n2,5\nAna Maria\nverdadeiro');
    expect(r.stdout).toBe('7 2.5 Ana Maria verdadeiro\n');
  });

  it('se, escolha e laços', () => {
    const r = rodar(prog('i, n, s: inteiro', [
      'leia(n)',
      'para i de 1 ate n faca\n  s <- s + i\nfimpara',
      'escreval(s)',
      'i <- 0\nenquanto i < 3 faca\n  i <- i + 1\nfimenquanto\nescreval(i)',
      'repita\n  i <- i - 1\nate i = 0\nescreval(i)',
      'para i de 10 ate 1 passo -3 faca\n  escreva(i, " ")\nfimpara\nescreval()',
      'escolha n\ncaso 1, 2\n  escreval("pequeno")\ncaso 5\n  escreval("cinco")\noutrocaso\n  escreval("outro")\nfimescolha',
      'se n > 3 entao\n  escreval("maior")\nsenao\n  escreval("menor")\nfimse',
      'para i de 1 ate 100 faca\n  se i = 4 entao\n    interrompa\n  fimse\nfimpara\nescreval(i)',
    ].join('\n')), '5');
    expect(r.stdout).toBe('15\n3\n0\n10 7 4 1 \ncinco\nmaior\n4\n');
  });

  it('funções, procedimentos e recursão', () => {
    const extra = [
      'funcao fat(n: inteiro): inteiro\ninicio\n  se n <= 1 entao\n    retorne 1\n  fimse\n  retorne n * fat(n - 1)\nfimfuncao',
      'procedimento linha(c: caractere; n: inteiro)\nvar i: inteiro\ninicio\n  para i de 1 ate n faca\n    escreva(c)\n  fimpara\n  escreval()\nfimprocedimento',
    ].join('\n');
    const r = rodar(prog('x: inteiro', 'escreval(fat(10))\nlinha("*", 3)', extra));
    expect(r).toMatchObject({ status: 'ok', stdout: '3628800\n***\n' });
  });

  it('funções prontas', () => {
    const r = rodar(prog('s: caractere', 's <- "Banana"\nescreval(abs(-3), " ", raizq(16), " ", quad(5), " ", int(7.9), " ", arredonda(2.5), " ", compr(s), " ", maiusc(s), " ", copia(s, 2, 3), " ", pos("na", s))'));
    expect(r.stdout).toBe('3 4.0 25 7 3 6 BANANA ana 3\n');
  });

  it('palavras-chave sem diferenciar acentos nem maiúsculas', () => {
    const r = rodar('ALGORITMO "x"\nVAR média: REAL\nINÍCIO\n  média <- 1\n  SE média = 1 ENTÃO\n    ESCREVAL("sim")\n  SENÃO\n    escreval("não")\n  FIMSE\nFIMALGORITMO');
    expect(r.stdout).toBe('sim\n');
  });
});

describe('pseudocódigo: erros', () => {
  const erro = (codigo: string, entrada = '') => {
    const r = rodar(codigo, entrada);
    return { status: r.status, linha: r.diagnostics?.[0]?.line, msg: r.diagnostics?.[0]?.message ?? '' };
  };

  it('erros de sintaxe com a linha certa', () => {
    expect(erro(prog('x: inteiro', 'y <- 1'))).toMatchObject({ status: 'compile_error', linha: 6, msg: expect.stringContaining('"y" não foi declarada') });
    expect(erro(prog('x: inteiro', 'se x == 1 entao\nfimse'))).toMatchObject({ linha: 6, msg: expect.stringContaining('"="') });
    expect(erro(prog('x: inteiro', 'x = 1'))).toMatchObject({ msg: expect.stringContaining('<-') });
    expect(erro(prog('x: inteiro', 'se x > 1 entao\n  x <- 1'))).toMatchObject({ msg: expect.stringContaining('faltou "fimse" para fechar o "se" da linha 6') });
    expect(erro(prog('x: inteiro', 'enquanto x < 1\n x <- 1\nfimenquanto'))).toMatchObject({ msg: expect.stringContaining('"faca"') });
    expect(erro(prog('x: inteiro', 'se 1 < x < 3 entao\nfimse'))).toMatchObject({ msg: expect.stringContaining('encadear') });
    expect(erro(prog('se: inteiro', 'x <- 1'))).toMatchObject({ msg: expect.stringContaining('palavra reservada') });
    expect(erro(prog('x: inteiro', 'interrompa'))).toMatchObject({ msg: expect.stringContaining('laço') });
  });

  it('erros de execução com a linha certa', () => {
    expect(erro(prog('x: inteiro', 'x <- 1\nx <- 5 / 2'))).toMatchObject({ status: 'runtime_error', linha: 7, msg: expect.stringContaining('real 2.5') });
    expect(erro(prog('x: inteiro', 'x <- 0\nescreval(10 div x)'))).toMatchObject({ status: 'runtime_error', msg: expect.stringContaining('divisão por zero') });
    expect(erro(prog('x: inteiro', 'leia(x)'), 'abc')).toMatchObject({ msg: expect.stringContaining('"abc"') });
    expect(erro(prog('x: inteiro', 'leia(x)'), '')).toMatchObject({ msg: expect.stringContaining('entrada acabou') });
    expect(erro(prog('x: inteiro', 'se x entao\nfimse'))).toMatchObject({ msg: expect.stringContaining('verdadeiro ou falso') });
    expect(erro(prog('x: inteiro', 'escreval(f(1))', 'funcao f(n: inteiro): inteiro\ninicio\n  retorne f(n + 1)\nfimfuncao'))).toMatchObject({ msg: expect.stringContaining('pilha estourou') });
  });

  it('laço infinito vira timeout pelo limite de passos', () => {
    expect(rodar(prog('x: inteiro', 'enquanto verdadeiro faca\n  x <- 1\nfimenquanto')).status).toBe('timeout');
  });
});

describe('pseudocódigo: rastro', () => {
  it('cada passo traz a linha, o nó e as variáveis', () => {
    const r = rastrear(prog('a, b: inteiro', 'leia(a)\nb <- a * 2\nse b > 5 entao\n  escreval(b)\nfimse'), '4');
    expect(r.erro).toBeUndefined();
    expect(r.eventos.map((e) => e.tipo)).toEqual(['inicio', 'leia', 'atrib', 'condicao', 'escreva', 'fim']);
    const cond = r.eventos[3]!;
    expect(cond).toMatchObject({ linha: 8, texto: 'b > 5', resultado: true });
    expect(r.eventos[2]!.quadros?.[0]?.vars.map((v) => v.valor)).toEqual(['4', '8']);
    expect(r.eventos.at(-1)!.saida).toBe('8\n');
  });

  it('chamadas aparecem na pilha de quadros', () => {
    const r = rastrear(prog('x: inteiro', 'x <- dobro(3)', 'funcao dobro(n: inteiro): inteiro\ninicio\n  retorne n * 2\nfimfuncao'));
    const chamada = r.eventos.find((e) => e.tipo === 'chamada')!;
    expect(chamada.quadros?.map((q) => q.nome)).toEqual(['programa principal', 'dobro(3)']);
    expect(r.eventos.find((e) => e.tipo === 'retorno')).toMatchObject({ valor: '6' });
  });

  it('guarda o erro e o rastro até ele', () => {
    const r = rastrear(prog('x: inteiro', 'x <- 1\nx <- x div 0'));
    expect(r.erro).toMatchObject({ tipo: 'execucao', linha: 7 });
    expect(r.eventos.length).toBe(2);
  });

  it('expressões soltas (tabela-verdade) aceitam -> e <->', () => {
    expect(analisarExpressao('p -> q e r').k).toBe('bin');
    expect(() => analisarExpressao('p e')).toThrow(/terminou/);
  });
});
