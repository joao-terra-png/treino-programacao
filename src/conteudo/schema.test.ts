import { describe, expect, it } from 'vitest';
import { ArquivoExerciciosSchema, ExercicioSchema, TrilhaSchema } from './schema';
import { MIN_PROBLEMAS, validarEstrutura, type TrilhaBruta } from './estrutura';

const exercicio = {
  id: 'py-teste-01',
  titulo: 'Dobro',
  enunciado: ['Leia um número e', 'imprima o dobro.'],
  dificuldade: 'facil',
  linguagens: ['python'],
  testes: [{ entrada: '2', saida: '4' }, { entrada: ['3'], saida: ['6'], oculto: true }],
  solucao: { python: ['n = int(input())', 'print(2 * n)'] },
};

describe('ExercicioSchema', () => {
  it('aceita um exercício mínimo e preenche os padrões', () => {
    const ex = ExercicioSchema.parse(exercicio);
    expect(ex.enunciado).toBe('Leia um número e\nimprima o dobro.');
    expect(ex.solucao.python).toBe('n = int(input())\nprint(2 * n)');
    expect(ex.testes[1]).toEqual({ entrada: '3', saida: '6', oculto: true });
    expect(ex.testes[0]!.oculto).toBe(false);
    expect(ex).toMatchObject({ codigoInicial: {}, dicas: [], tentativasParaSolucao: 3, tempoLimiteMs: 5000, correcao: 'saida' });
  });

  it.each([
    ['id inválido', { id: 'Py Teste' }],
    ['dificuldade desconhecida', { dificuldade: 'impossivel' }],
    ['linguagem desconhecida', { linguagens: ['rust'] }],
    ['sem testes', { testes: [] }],
    ['só testes ocultos', { testes: [{ saida: '1', oculto: true }] }],
    ['falta solução de uma linguagem', { linguagens: ['python', 'c'] }],
    ['solução de linguagem não permitida', { solucao: { python: 'x', csharp: 'y' } }],
    ['campo desconhecido', { titlo: 'x' }],
    ['caso sem saída', { testes: [{ entrada: '1' }] }],
  ])('rejeita: %s', (_nome, mudanca) => {
    expect(ExercicioSchema.safeParse({ ...exercicio, ...mudanca }).success).toBe(false);
  });

  it('o arquivo precisa de pelo menos um exercício', () => {
    expect(ArquivoExerciciosSchema.safeParse({ exercicios: [] }).success).toBe(false);
    expect(ArquivoExerciciosSchema.safeParse({ exercicios: [exercicio] }).success).toBe(true);
  });
});

describe('exercícios Web', () => {
  const dom = {
    id: 'web-teste-01', titulo: 'Título', enunciado: 'x', dificuldade: 'facil', correcao: 'dom', linguagens: ['html'],
    verificacoes: [{ descricao: 'tem h1', codigo: "afirmar($('h1'), 'falta');" }],
    solucao: { html: '<h1>oi</h1>' },
  };

  it('aceita a correção pelo DOM', () => {
    expect(ExercicioSchema.parse(dom).verificacoes?.[0]?.oculto).toBe(false);
  });

  it.each([
    ['dom sem verificações', { verificacoes: [] }],
    ['dom com testes', { testes: [{ saida: '1' }] }],
    ['dom em outra linguagem', { linguagens: ['javascript'], solucao: { javascript: 'x' } }],
    ['só verificações ocultas', { verificacoes: [{ descricao: 'a', codigo: 'b', oculto: true }] }],
    ['módulo com nome fora do formato', { modulos: { 'util.js': 'export const a = 1;' } }],
  ])('rejeita: %s', (_nome, mudanca) => {
    expect(ExercicioSchema.safeParse({ ...dom, ...mudanca }).success).toBe(false);
  });

  it('verificações só na correção pelo DOM, módulos só em JavaScript/HTML', () => {
    expect(ExercicioSchema.safeParse({ ...exercicio, verificacoes: dom.verificacoes }).success).toBe(false);
    expect(ExercicioSchema.safeParse({ ...exercicio, modulos: { './a.js': 'x' } }).success).toBe(false);
    expect(ExercicioSchema.safeParse({ ...dom, modulos: { './a.js': ['export const a = 1;'] } }).success).toBe(true);
  });
});

describe('exercícios de Git', () => {
  const g = {
    id: 'git-teste-01', titulo: 'Título', enunciado: 'x', dificuldade: 'facil', correcao: 'git', linguagens: ['git'],
    preparacao: ['git init -q projeto', 'cd projeto'],
    verificacoes: [{ descricao: 'é repositório', codigo: "afirmar(existeRepo(), 'falta');" }],
    solucao: { git: ['git init'] },
  };

  it('aceita a correção pelo estado do repositório', () => {
    expect(ExercicioSchema.parse(g).preparacao).toBe('git init -q projeto\ncd projeto');
    expect(ExercicioSchema.safeParse({ ...g, pasta: '~/receitas' }).success).toBe(true);
  });

  it.each([
    ['sem verificações', { verificacoes: [] }],
    ['com testes', { testes: [{ saida: '1' }] }],
    ['em outra linguagem', { linguagens: ['python'], solucao: { python: 'x' } }],
    ['sem solução', { solucao: {} }],
    ['com código inicial', { codigoInicial: { git: 'git status' } }],
    ['pasta fora de ~', { pasta: '/etc' }],
  ])('rejeita: %s', (_nome, mudanca) => {
    expect(ExercicioSchema.safeParse({ ...g, ...mudanca }).success).toBe(false);
  });
});

describe('ExercicioSchema: correções da AOC', () => {
  const rv = {
    id: 'aoc-t-01', titulo: 'Soma', enunciado: 'x', dificuldade: 'facil', linguagens: ['riscv'], correcao: 'riscv',
    solucao: { riscv: '.text\nmain:' }, conferir: 'a0', variacoes: ['a1 = 2'],
  };
  const exp = { ...rv, linguagens: ['digital'], correcao: 'expressao', solucao: { digital: 'A' }, funcao: 'm(1)', variaveis: ['A'], conferir: undefined, variacoes: undefined };
  const circ = { ...exp, correcao: 'circuito', funcao: undefined, variaveis: undefined, codigoInicial: { digital: 'entrada A' }, portas: ['nand'], maxPortas: 2 };

  it('aceita riscv, expressao, circuito e fsm', () => {
    expect(ExercicioSchema.safeParse(rv).success).toBe(true);
    expect(ExercicioSchema.safeParse(exp).success).toBe(true);
    expect(ExercicioSchema.safeParse(circ).success).toBe(true);
    expect(ExercicioSchema.safeParse({ ...circ, correcao: 'fsm', portas: undefined, maxPortas: undefined }).success).toBe(true);
  });

  it.each([
    ['riscv sem conferir', { ...rv, conferir: undefined }],
    ['riscv com testes', { ...rv, testes: [{ saida: '1' }] }],
    ['riscv em outra linguagem', { ...rv, linguagens: ['c'], solucao: { c: 'x' } }],
    ['expressao sem função', { ...exp, funcao: undefined }],
    ['função fora da expressao', { ...rv, funcao: 'm(1)' }],
    ['portas fora do circuito', { ...exp, portas: ['and'] }],
    ['circuito sem código inicial', { ...circ, codigoInicial: {} }],
    ['variável inválida', { ...exp, variaveis: ['a'] }],
  ])('rejeita: %s', (_nome, ex) => {
    expect(ExercicioSchema.safeParse(ex).success).toBe(false);
  });
});

describe('TrilhaSchema', () => {
  it('exige pastas no formato "NN-nome"', () => {
    const base = { titulo: 'Python', descricao: 'x', linguagem: 'python' };
    expect(TrilhaSchema.safeParse({ ...base, topicos: [{ pasta: '01-sintaxe', titulo: 'a', resumo: 'b' }] }).success).toBe(true);
    expect(TrilhaSchema.safeParse({ ...base, topicos: [{ pasta: 'sintaxe', titulo: 'a', resumo: 'b' }] }).success).toBe(false);
  });
});

describe('validarEstrutura', () => {
  const ex = (id: string, dificuldade = 'facil') => ({ ...exercicio, id, dificuldade });
  const trilha = (pastas: TrilhaBruta['pastas']): TrilhaBruta => ({
    id: 't', caminho: 'content/t',
    trilha: { titulo: 'T', descricao: 'd', linguagem: 'python', topicos: [{ pasta: '01-a', titulo: 'A', resumo: 'r' }] },
    pastas,
  });

  it('aponta poucos exercícios, dificuldade única, ids repetidos e pastas sobrando', () => {
    const { erros } = validarEstrutura([trilha({
      '01-a': { teoria: '# A', exercicios: { exercicios: [ex('x'), ex('x'), ex('y')] } },
      '02-b': {},
    })]);
    expect(erros.join('\n')).toMatch(/só 3 exercícios/);
    expect(erros.join('\n')).toMatch(/varie a dificuldade/);
    expect(erros.join('\n')).toMatch(/"x" repetido/);
    expect(erros.join('\n')).toMatch(/02-b: pasta não listada/);
  });

  it('aponta teoria malformada e arquivos faltando', () => {
    expect(validarEstrutura([trilha({ '01-a': { teoria: ':::quiz' } })]).erros.join('\n')).toMatch(/teoria.md: linha 1.*exercicios.json: arquivo não encontrado/s);
  });

  it('aceita uma trilha correta', () => {
    const exs = [ex('a'), ex('b'), ex('c', 'medio'), ex('d', 'dificil')];
    const r = validarEstrutura([trilha({ '01-a': { teoria: '# A', exercicios: { exercicios: exs } } })]);
    expect(r.erros).toEqual([]);
    expect(r.trilhas[0]!.topicos[0]!.exercicios).toHaveLength(4);
  });
});

describe('problemas gerais', () => {
  const problema = (id: string, extra: object = {}) => ({
    ...exercicio, id, tags: ['strings'], linguagens: ['python', 'csharp', 'c', 'cpp'],
    solucao: { python: 'x', csharp: 'x', c: 'x', cpp: 'x' }, ...extra,
  });
  const muitos = (n: number) => Array.from({ length: n }, (_, i) => problema(`p-${i}`));

  it('aceita problemas com tags e as quatro linguagens', () => {
    const r = validarEstrutura([], { exercicios: muitos(MIN_PROBLEMAS) });
    expect(r.erros).toEqual([]);
    expect(r.problemas).toHaveLength(MIN_PROBLEMAS);
    expect(r.problemas[0]!.tags).toEqual(['strings']);
  });

  it('aponta poucos problemas, falta de tag, linguagem faltando e id repetido com uma trilha', () => {
    const lista = [problema('a', { tags: [] }), problema('b', { linguagens: ['python'], solucao: { python: 'x' } }), problema('py-teste-01')];
    const t: TrilhaBruta = {
      id: 't', caminho: 'content/t',
      trilha: { titulo: 'T', descricao: 'd', linguagem: 'python', topicos: [{ pasta: '01-a', titulo: 'A', resumo: 'r' }] },
      pastas: { '01-a': { teoria: '# A', exercicios: { exercicios: [exercicio, { ...exercicio, id: 'x2' }, { ...exercicio, id: 'x3', dificuldade: 'medio' }, { ...exercicio, id: 'x4' }] } } },
    };
    const erros = validarEstrutura([t], { exercicios: lista }).erros.join('\n');
    expect(erros).toMatch(/só 3 problemas/);
    expect(erros).toMatch(/"a" precisa de pelo menos uma tag/);
    expect(erros).toMatch(/"b" precisa aceitar todas as linguagens \(faltam c, cpp, csharp\)/);
    expect(erros).toMatch(/"py-teste-01" repetido/);
  });

  it('chamados do Modo Carreira: problema que não existe, problema repetido e data fora de 2010', () => {
    const chamado = (id: string, problemaId: string, extra = {}) => ({
      id, tipo: 'problema', problema: problemaId, de: 'Ana', empresa: 'Loja', assunto: 'Ajuda', chegada: '2010-03-15T09:12', mensagem: ['Oi'], ...extra,
    });
    const ok = validarEstrutura([], { exercicios: muitos(MIN_PROBLEMAS) }, { chamados: [chamado('c1', 'p-0')] });
    expect(ok.erros).toEqual([]);
    expect(ok.chamados[0]!.mensagem).toBe('Oi');
    const erros = validarEstrutura([], { exercicios: muitos(MIN_PROBLEMAS) },
      { chamados: [chamado('c1', 'p-0'), chamado('c2', 'p-0'), chamado('c3', 'nada')] }).erros.join('\n');
    expect(erros).toMatch(/"p-0" está em mais de um chamado/);
    expect(erros).toMatch(/"c3" aponta para o problema "nada"/);
    expect(validarEstrutura([], undefined, { chamados: [chamado('c1', 'x', { chegada: '2026-01-01T10:00' })] }).erros.join()).toMatch(/2010-03-15T09:12/);
  });

  it('rejeita tag desconhecida', () => {
    expect(ExercicioSchema.safeParse({ ...exercicio, tags: ['culinaria'] }).success).toBe(false);
  });
});

// Todo o conteúdo de verdade, lido pelo Vite (sem executar o código: isso é o validador do CI).
describe('conteúdo em content/', () => {
  const trilhas = import.meta.glob<unknown>('/content/**/trilha.json', { eager: true, import: 'default' });
  const exercicios = import.meta.glob<unknown>('/content/**/exercicios.json', { eager: true, import: 'default' });
  const teorias = import.meta.glob<string>('/content/**/teoria.md', { eager: true, query: '?raw', import: 'default' });

  const brutas: TrilhaBruta[] = Object.entries(trilhas).map(([arquivo, trilha]) => {
    const pasta = arquivo.slice(0, -'/trilha.json'.length);
    const pastas: TrilhaBruta['pastas'] = {};
    const dentro = (f: string) => f.startsWith(`${pasta}/`) ? f.slice(pasta.length + 1).split('/') : null;
    for (const [f, v] of Object.entries(exercicios)) { const p = dentro(f); if (p?.length === 2) (pastas[p[0]!] ??= {}).exercicios = v; }
    for (const [f, v] of Object.entries(teorias)) { const p = dentro(f); if (p?.length === 2) (pastas[p[0]!] ??= {}).teoria = v; }
    return { id: pasta.slice(pasta.lastIndexOf('/') + 1), caminho: pasta.slice(1), trilha, pastas };
  });

  it('existe pelo menos uma trilha', () => {
    expect(brutas.length).toBeGreaterThan(0);
  });

  const problemas = Object.values(import.meta.glob<unknown>('/content/problemas/problemas.json', { eager: true, import: 'default' }))[0];

  const chamados = Object.values(import.meta.glob<unknown>('/content/carreira/chamados.json', { eager: true, import: 'default' }))[0];

  it('tudo segue o schema e as regras entre arquivos (trilhas, problemas gerais e chamados)', () => {
    const r = validarEstrutura(brutas, problemas, chamados);
    expect(r.erros).toEqual([]);
    expect(r.problemas.length).toBeGreaterThanOrEqual(MIN_PROBLEMAS);
    expect(r.chamados.length).toBe(r.problemas.length);
  });
});

describe('exercícios de Verilog e de vários arquivos', () => {
  const verilog = {
    id: 'aoc-sv-99', titulo: 'LEDs', enunciado: 'x', dificuldade: 'facil', linguagens: ['verilog'], correcao: 'verilog',
    solucao: { verilog: 'module top(); endmodule' },
    vetores: [{ entradas: { SW: 1 }, esperado: { LEDR: 1 } }, { esperado: { LEDR: 0 }, oculto: true }],
  };

  it('aceita vetores com o primeiro visível', () => {
    expect(ExercicioSchema.parse(verilog).vetores).toHaveLength(2);
  });

  it.each([
    ['sem vetores', { vetores: [] }],
    ['primeiro vetor oculto', { vetores: [{ esperado: { LEDR: 1 }, oculto: true }] }],
    ['visível depois de oculto', { vetores: [{ esperado: {} }, { esperado: {}, oculto: true }, { esperado: {} }] }],
    ['com testes de saída', { testes: [{ saida: '1' }] }],
  ])('recusa: %s', (_, mudanca) => {
    expect(ExercicioSchema.safeParse({ ...verilog, ...mudanca }).success).toBe(false);
  });

  it('confere as extensões dos arquivos de um pacote', () => {
    const c = (codigo: string) => ({ ...exercicio, id: 'c-teste-01', linguagens: ['c'], solucao: { c: codigo } });
    expect(ExercicioSchema.safeParse(c('// ===== arquivo: main.c =====\nint main(){}\n\n// ===== arquivo: a.h =====\n')).success).toBe(true);
    expect(ExercicioSchema.safeParse(c('// ===== arquivo: main.py =====\nprint(1)')).success).toBe(false);
  });
});
