import { describe, expect, it } from 'vitest';
import { ArquivoExerciciosSchema, ExercicioSchema, TrilhaSchema } from './schema';
import { validarEstrutura, type TrilhaBruta } from './estrutura';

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

  it('tudo segue o schema e as regras entre arquivos', () => {
    expect(validarEstrutura(brutas).erros).toEqual([]);
  });
});
