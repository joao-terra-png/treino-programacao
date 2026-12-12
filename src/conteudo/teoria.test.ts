import { describe, expect, it } from 'vitest';
import { dividirLacunas, lacunaCorreta, lerTeoria, preencherLacunas, ErroTeoria } from './teoria';

const md = (linhas: string[]) => linhas.join('\n');

describe('lerTeoria', () => {
  it('separa Markdown comum dos blocos interativos', () => {
    const blocos = lerTeoria(md([
      '# Título',
      'Texto.',
      '',
      ':::executar',
      'Rode isto:',
      '```python',
      'print(input())',
      '```',
      '```entrada',
      'oi',
      '```',
      ':::',
      '',
      'Mais texto.',
    ]), 'python');
    expect(blocos).toHaveLength(3);
    expect(blocos[0]).toEqual({ tipo: 'markdown', texto: '# Título\nTexto.' });
    expect(blocos[1]).toMatchObject({ tipo: 'executar', linha: 4, texto: 'Rode isto:', linguagem: 'python', codigo: 'print(input())', entrada: 'oi', esperaErro: false });
    expect(blocos[2]).toEqual({ tipo: 'markdown', texto: 'Mais texto.' });
  });

  it('usa a linguagem padrão quando a cerca não diz', () => {
    const [b] = lerTeoria(md([':::executar erro', '```', 'x', '```', ':::']), 'csharp');
    expect(b).toMatchObject({ tipo: 'executar', linguagem: 'csharp', esperaErro: true });
  });

  it('lê "preveja a saída"', () => {
    const [b] = lerTeoria(md([':::preveja', '```python', 'print(1 + 1)', '```', '```saida', '2', '```', ':::']), 'python');
    expect(b).toMatchObject({ tipo: 'preveja', codigo: 'print(1 + 1)', saida: '2' });
  });

  it('lê o quiz com opções e explicação', () => {
    const [b] = lerTeoria(md([
      ':::quiz',
      'Quanto é `7 // 2`?',
      '- [ ] 3.5',
      '- [x] 3',
      '* [ ] 4',
      '---',
      '`//` é a divisão inteira.',
      ':::',
    ]), 'python');
    expect(b).toEqual({
      tipo: 'quiz', linha: 1, pergunta: 'Quanto é `7 // 2`?',
      opcoes: [{ texto: '3.5', correta: false }, { texto: '3', correta: true }, { texto: '4', correta: false }],
      explicacao: '`//` é a divisão inteira.',
    });
  });

  it('lê a lacuna com respostas alternativas', () => {
    const [b] = lerTeoria(md([':::lacuna', '```python', 'for i in [[range]](3):', '    print([[i|i ]])', '```', '```saida', '0', '1', '2', '```', ':::']), 'python');
    expect(b).toMatchObject({ tipo: 'lacuna', saida: '0\n1\n2' });
    if (b?.tipo !== 'lacuna') throw new Error();
    expect(b.partes).toEqual(['for i in ', { respostas: ['range'] }, '(3):\n    print(', { respostas: ['i', 'i'] }, ')']);
    expect(preencherLacunas(b.partes)).toBe('for i in range(3):\n    print(i)');
  });

  it('lê as caixas de erro comum, comparação e nota', () => {
    const blocos = lerTeoria(md([
      ':::erro-comum Esquecer os dois-pontos', 'Texto', ':::',
      ':::comparacao C', '```c', 'int x = 1;', '```', ':::',
      ':::nota', 'Uma nota.', ':::',
    ]), 'python');
    expect(blocos).toEqual([
      { tipo: 'caixa', linha: 1, variante: 'erro-comum', titulo: 'Esquecer os dois-pontos', texto: 'Texto' },
      { tipo: 'caixa', linha: 4, variante: 'comparacao', titulo: 'Comparando com C', texto: '```c\nint x = 1;\n```' },
      { tipo: 'caixa', linha: 9, variante: 'nota', titulo: 'Nota', texto: 'Uma nota.' },
    ]);
  });

  it('não confunde ":::" dentro de bloco de código com bloco interativo', () => {
    const blocos = lerTeoria(md(['```', ':::quiz', '```', ':::nota', '```', ':::', '```', ':::']), 'python');
    expect(blocos).toEqual([
      { tipo: 'markdown', texto: '```\n:::quiz\n```' },
      { tipo: 'caixa', linha: 4, variante: 'nota', titulo: 'Nota', texto: '```\n:::\n```' },
    ]);
  });

  it.each([
    [[':::quiz', '- [x] a', '---', 'x', ':::'], /2 opções/],
    [[':::quiz', '- [ ] a', '- [ ] b', '---', 'x', ':::'], /opção correta/],
    [[':::quiz', '- [ ] a', '- [x] b', ':::'], /explicação/],
    [[':::preveja', '```python', 'x', '```', ':::'], /saida/],
    [[':::lacuna', '```python', 'x', '```', ':::'], /\[\[resposta\]\]/],
    [[':::executar', 'texto', ':::'], /trecho de código/],
    [[':::executar', '```rust', 'x', '```', ':::'], /desconhecida/],
    [[':::video', ':::'], /desconhecido/],
    [[':::nota', 'x'], /fechamento/],
    [['texto', ':::'], /sem bloco aberto/],
    [[':::comparacao', 'x', ':::'], /linguagem/],
  ])('rejeita bloco malformado %#', (linhas, erro) => {
    expect(() => lerTeoria(md(linhas), 'python')).toThrow(erro);
    expect(() => lerTeoria(md(linhas), 'python')).toThrow(ErroTeoria);
  });

  it('lê o terminal de Git com a preparação', () => {
    const [b] = lerTeoria(md([':::terminal', 'Rode `git status`.', '```preparacao', 'git init -q projeto', 'cd projeto', '```', ':::']), 'git');
    expect(b).toMatchObject({ tipo: 'terminal', texto: 'Rode `git status`.', preparacao: 'git init -q projeto\ncd projeto' });
    expect(() => lerTeoria(md([':::terminal', '```git', 'x', '```', ':::']), 'git')).toThrow(ErroTeoria);
  });

  it('lê os blocos da AOC', () => {
    const blocos = lerTeoria(md([
      ':::riscv', 'Rode.', '```riscv', 'li a0, 1', '```', '```entrada', '5', '```', ':::',
      ':::decodificador lw t0, 8(sp)', ':::',
      ':::karnaugh A B C', '```funcao', 'm(3,5,6,7)', '```', ':::',
      ':::circuito', '```circuito', 'entrada A', '```', ':::',
      ':::fsm', '```fsm', 'moore', '```', ':::',
      ':::ieee754 -6.25', ':::',
    ]), 'c');
    expect(blocos.map((b) => b.tipo)).toEqual(['riscv', 'decodificador', 'karnaugh', 'circuito', 'fsm', 'ieee754']);
    expect(blocos[0]).toMatchObject({ codigo: 'li a0, 1', entrada: '5' });
    expect(blocos[1]).toMatchObject({ inicial: 'lw t0, 8(sp)' });
    expect(blocos[2]).toMatchObject({ nomes: ['A', 'B', 'C'], funcao: 'm(3,5,6,7)' });
    expect(blocos[5]).toMatchObject({ valor: '-6.25' });
    expect(() => lerTeoria(md([':::karnaugh A', ':::']), 'c')).toThrow(ErroTeoria);
    expect(() => lerTeoria(md([':::riscv', 'sem código', ':::']), 'c')).toThrow(ErroTeoria);
    expect(() => lerTeoria(md([':::circuito', '```fsm', 'x', '```', ':::']), 'c')).toThrow(ErroTeoria);
  });

  it('lê os blocos do processador (datapath, pipeline, cache, desempenho)', () => {
    const blocos = lerTeoria(md([
      ':::pipeline sem-forwarding 2-bits', 'Veja.', '```riscv', 'li a0, 1', '```', ':::',
      ':::cache tamanho=64 vias=total FIFO write-through', '```enderecos', '0x0 E:0x10', '```', ':::',
      ':::desempenho mix', '```mix', 'alu 50% 1, load 50% 5', '```', ':::',
      ':::desempenho amdahl fracao=0.8', ':::',
    ]), 'c');
    expect(blocos[0]).toMatchObject({ tipo: 'pipeline', texto: 'Veja.', codigo: 'li a0, 1', opcoes: { forwarding: false, predicao: '2-bits' } });
    expect(blocos[1]).toMatchObject({ enderecos: '0x0 E:0x10', opcoes: { tamanho: 64, vias: 'total', substituicao: 'FIFO', escrita: 'write-through' } });
    expect(blocos[2]).toMatchObject({ opcoes: { modo: 'mix', mix: 'alu 50% 1, load 50% 5' } });
    expect(blocos[3]).toMatchObject({ opcoes: { modo: 'amdahl', fracao: 0.8 } });
    expect(() => lerTeoria(md([':::datapath', 'sem programa', ':::']), 'c')).toThrow(ErroTeoria);
    expect(() => lerTeoria(md([':::cache', ':::']), 'c')).toThrow(ErroTeoria);
    expect(() => lerTeoria(md([':::desempenho', ':::']), 'c')).toThrow(ErroTeoria);
    expect(() => lerTeoria(md([':::pipeline voar', '```riscv', 'nop', '```', ':::']), 'c')).toThrow(ErroTeoria);
  });

  it('lê o bloco da placa (Verilog, um arquivo ou vários)', () => {
    const [b] = lerTeoria(md([':::placa', 'Mexa nas chaves.', '```verilog', 'module top(); endmodule', '```', ':::']), 'c');
    expect(b).toMatchObject({ tipo: 'placa', texto: 'Mexa nas chaves.', codigo: 'module top(); endmodule' });
    expect(() => lerTeoria(md([':::placa', '```c', 'x', '```', ':::']), 'c')).toThrow(ErroTeoria);
  });

  it('informa a linha do erro', () => {
    try {
      lerTeoria(md(['a', 'b', ':::quiz', '- [ ] x', ':::']), 'python');
      expect.unreachable();
    } catch (e) {
      expect((e as ErroTeoria).linha).toBe(3);
    }
  });
});

describe('lacunas', () => {
  it('confere ignorando espaços nas pontas e repetidos', () => {
    const [, lac] = dividirLacunas('x = [[a + b|b + a]]');
    if (!lac || typeof lac === 'string') throw new Error();
    expect(lacunaCorreta(lac, ' a  +  b ')).toBe(true);
    expect(lacunaCorreta(lac, 'b + a')).toBe(true);
    expect(lacunaCorreta(lac, 'a+b')).toBe(false);
  });
  it('colchetes do código junto da lacuna ficam na resposta', () => {
    expect(dividirLacunas('soma(v[[[1:]]])')).toEqual(['soma(v', { respostas: ['[1:]'] }, ')']);
    expect(dividirLacunas('[p[[[0]]] for p in s.[[split()]]]')).toEqual([
      '[p', { respostas: ['[0]'] }, ' for p in s.', { respostas: ['split()'] }, ']',
    ]);
  });
  it('preenche com as respostas dadas', () => {
    expect(preencherLacunas(dividirLacunas('[[a]] e [[b]]'), ['1', '2'])).toBe('1 e 2');
  });
});

describe('blocos da lógica (Fase 4)', () => {
  it('visualizar com e sem entrada', () => {
    const b = lerTeoria(md([':::visualizar bubble-sort', 'Veja:', '```entrada', '5 3 1', '```', ':::', ':::visualizar tabuada', ':::']), 'pseudocodigo');
    expect(b[0]).toMatchObject({ tipo: 'visualizar', id: 'bubble-sort', texto: 'Veja:', entrada: '5 3 1' });
    expect(b[1]).toEqual({ tipo: 'visualizar', linha: 7, id: 'tabuada', texto: '' });
    expect(() => lerTeoria(':::visualizar\n:::', 'python')).toThrow(/id da visualização/);
  });
  it('passo a passo, fluxograma e teste de mesa só com pseudocódigo', () => {
    const cod = ['```', 'inicio', 'fimalgoritmo', '```'];
    const b = lerTeoria(md([':::passo-a-passo', ...cod, ':::', ':::fluxograma', ...cod, '```entrada', '3', '```', ':::', ':::teste-de-mesa n, s', ...cod, ':::']), 'pseudocodigo');
    expect(b.map((x) => x.tipo)).toEqual(['passo-a-passo', 'passo-a-passo', 'teste-de-mesa']);
    expect(b[0]).toMatchObject({ fluxograma: false, codigo: 'inicio\nfimalgoritmo' });
    expect(b[1]).toMatchObject({ fluxograma: true, entrada: '3' });
    expect(b[2]).toMatchObject({ colunas: ['n', 's'] });
    expect(() => lerTeoria(md([':::passo-a-passo', '```python', 'x', '```', ':::']), 'python')).toThrow(/só aceita pseudocódigo/);
  });
  it('tabela-verdade: modos e expressão', () => {
    const b = lerTeoria(md([':::tabela-verdade', '```expressao', 'p e q', '```', ':::', ':::tabela-verdade livre', ':::']), 'pseudocodigo');
    expect(b[0]).toMatchObject({ tipo: 'tabela-verdade', modo: 'preencher', expressao: 'p e q' });
    expect(b[1]).toMatchObject({ modo: 'livre', expressao: '' });
    expect(() => lerTeoria(':::tabela-verdade mostrar\n:::', 'python')).toThrow(/precisa de uma cerca/);
    expect(() => lerTeoria(':::tabela-verdade x\n:::', 'python')).toThrow(/modo "x"/);
  });
});

describe('blocos de análise (Fase 5)', () => {
  const md = (l: string[]) => l.join('\n');
  it('complexidade, teorema-mestre, medicao e corrida', () => {
    const blocos = lerTeoria(md([
      ':::complexidade n nlogn n2', 'Compare.', ':::',
      ':::teorema-mestre 3 2 1', ':::',
      ':::medicao insertion merge', 'Meça.', ':::',
      ':::corrida bubble-sort merge-sort', ':::',
      ':::corrida', ':::',
    ]), 'c');
    expect(blocos).toMatchObject([
      { tipo: 'complexidade', funcoes: ['n', 'nlogn', 'n2'], texto: 'Compare.' },
      { tipo: 'teorema-mestre', a: 3, b: 2, k: 1 },
      { tipo: 'medicao', algoritmos: ['insertion', 'merge'] },
      { tipo: 'corrida', a: 'bubble-sort', b: 'merge-sort' },
      { tipo: 'corrida' },
    ]);
    expect(lerTeoria(md([':::teorema-mestre', ':::']), 'c')[0]).toMatchObject({ a: 2, b: 2, k: 1 });
  });

  it('erros claros', () => {
    expect(() => lerTeoria(md([':::complexidade n4', ':::']), 'c')).toThrow(/função "n4"/);
    expect(() => lerTeoria(md([':::teorema-mestre 2 1 1', ':::']), 'c')).toThrow(/b > 1/);
    expect(() => lerTeoria(md([':::medicao', ':::']), 'c')).toThrow(/diga os algoritmos/);
    expect(() => lerTeoria(md([':::corrida bubble-sort', ':::']), 'c')).toThrow(/corrida/);
    expect(() => lerTeoria(md([':::complexidade', '```c', 'x', '```', ':::']), 'c')).toThrow(/não aceita cercas/);
  });
});

describe('blocos de robótica', () => {
  it('robo pede uma cerca arduino e uma arena; pid lê os ganhos', () => {
    const [r] = lerTeoria(md([':::robo', 'Texto.', '```arduino', 'void setup() {}', '```', '```arena', 'arena 100 50', '```', ':::']), 'circuito')
      .filter((b) => b.tipo === 'robo');
    expect(r).toMatchObject({ tipo: 'robo', codigo: 'void setup() {}', arena: 'arena 100 50' });
    expect(() => lerTeoria(md([':::robo', '```arduino', 'x', '```', ':::']), 'circuito')).toThrow(/arena/);
    const [p] = lerTeoria(md([':::pid kp=80 kd=2.5', ':::']), 'circuito').filter((b) => b.tipo === 'pid');
    expect(p).toMatchObject({ tipo: 'pid', arena: '', ganhos: { kp: 80, ki: 0, kd: 2.5, base: 150 } });
    expect(() => lerTeoria(md([':::pid kq=1', ':::']), 'circuito')).toThrow(/kq=1/);
  });
});
