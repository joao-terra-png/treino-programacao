// Schema (zod) do conteúdo em content/. Usado pela página (ao carregar), pelos testes e pelo
// validador do CI (scripts/validar-conteudo.mjs, que importa este arquivo direto no Node:
// por isso os imports relativos daqui levam a extensão .ts).
import { z } from 'zod';

/**
 * Texto de várias linhas: uma string ou uma lista de linhas (mais fácil de escrever e revisar em
 * JSON do que uma string cheia de "\n"). A lista é juntada com "\n".
 */
export const Texto = z
  .union([z.string(), z.array(z.string())])
  .transform((v) => (Array.isArray(v) ? v.join('\n') : v));

/** Linguagens com runner (mesmos nomes de src/runners/types.ts). */
export const LINGUAGENS = ['python', 'c', 'cpp', 'csharp', 'pseudocodigo', 'javascript', 'html', 'git', 'sql'] as const;
export const LinguagemSchema = z.enum(LINGUAGENS);
export type Linguagem = z.infer<typeof LinguagemSchema>;

export const DIFICULDADES = ['facil', 'medio', 'dificil'] as const;
export const DificuldadeSchema = z.enum(DIFICULDADES);
export type Dificuldade = z.infer<typeof DificuldadeSchema>;

/**
 * Tags dos problemas gerais (assunto). A ordem é a dos filtros na página; o título é o que aparece.
 * Para criar uma tag nova, acrescente aqui.
 */
export const TAGS = {
  strings: 'Strings',
  matematica: 'Matemática',
  simulacao: 'Simulação',
  ordenacao: 'Ordenação',
  recursao: 'Recursão',
  grafos: 'Grafos',
  'programacao-dinamica': 'Programação dinâmica',
} as const;
export type Tag = keyof typeof TAGS;
export const TagSchema = z.enum(Object.keys(TAGS) as [Tag, ...Tag[]]);

export const CORRECOES = ['saida', 'teste-de-mesa', 'tabela-verdade', 'estado', 'dom', 'git', 'sql'] as const;
export type Correcao = (typeof CORRECOES)[number];

const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use só letras minúsculas, números e hífens');

export const CasoTesteSchema = z.strictObject({
  /** stdin do programa. */
  entrada: Texto.default(''),
  /** stdout esperado (comparado sem ligar para espaços no fim das linhas e quebras de linha finais). */
  saida: Texto,
  /** Casos ocultos só rodam no "Enviar" e não mostram entrada nem saída. */
  oculto: z.boolean().default(false),
});
export type CasoTeste = z.infer<typeof CasoTesteSchema>;

const PorLinguagem = z.partialRecord(LinguagemSchema, Texto);

/**
 * Verificação de um exercício Web (correção "dom"): corpo de uma função assíncrona que roda dentro da
 * página do aluno, depois de ela carregar, com os ajudantes de src/runners/web-nucleo.ts ($, $$, afirmar,
 * texto, estilo, clicar, digitar, tecla, enviar, esperar, esperarAte, saida). Cada uma roda numa página nova.
 * Na correção "git", o corpo olha o repositório com os ajudantes de src/git/verificar.ts (commits, ramoAtual…).
 */
export const VerificacaoSchema = z.strictObject({
  /** O que é conferido, do jeito que o aluno lê ("Existe um <form> com 2 campos"). */
  descricao: z.string().min(1),
  codigo: Texto,
  /** Largura da janela em px (responsividade); padrão 800. */
  largura: z.number().int().min(280).max(1600).optional(),
  /** Ocultas só rodam no "Enviar" e não mostram a descrição. */
  oculto: z.boolean().default(false),
});
export type Verificacao = z.infer<typeof VerificacaoSchema>;

/** Módulos prontos que o código JavaScript pode importar: "./nome.js" → código. */
const Modulos = z.record(z.string().regex(/^\.\/[\w-]+\.js$/, 'use "./nome.js"'), Texto);

export const ExercicioSchema = z
  .strictObject({
    id: Slug,
    titulo: z.string().min(1),
    /** Markdown. */
    enunciado: Texto,
    dificuldade: DificuldadeSchema,
    /** Nas correções especiais (teste de mesa, tabela-verdade) não há código: fica ["pseudocodigo"]. */
    linguagens: z.array(LinguagemSchema).min(1).default(['pseudocodigo']),
    /** Assuntos (obrigatório nos problemas gerais; a primeira tag faz o papel do tópico nas estatísticas). */
    tags: z.array(TagSchema).default([]),
    codigoInicial: PorLinguagem.default({}),
    testes: z.array(CasoTesteSchema).default([]),
    /** Mostradas uma por vez, na ordem. */
    dicas: z.array(Texto).default([]),
    /** Solução de referência (uma por linguagem permitida). */
    solucao: PorLinguagem.default({}),
    /** A solução libera ao acertar ou depois de tantas submissões erradas. */
    tentativasParaSolucao: z.number().int().min(0).default(3),
    tempoLimiteMs: z.number().int().positive().max(30_000).default(5000),
    /**
     * Tipo de correção: "saida" (roda o código e compara a saída), "teste-de-mesa" (o aluno preenche a
     * tabela de execução de `algoritmo` com `entrada`) ou "tabela-verdade" (o aluno completa a tabela de
     * `expressao`) ou "estado" (qual o estado da `visualizacao` depois de cada marco das `perguntas`).
     * Os especiais não usam testes nem solução: a resposta é calculada. "dom" (Web) tem solução, mas no lugar
     * dos testes tem `verificacoes` do DOM da página.
     */
    correcao: z.enum(CORRECOES).default('saida'),
    /** dom e git: as verificações da página ou do repositório (no lugar dos testes de entrada e saída). */
    verificacoes: z.array(VerificacaoSchema).min(1).optional(),
    /** git: comandos que montam o repositório antes de o aluno começar (o aluno não os vê). */
    preparacao: Texto.optional(),
    /** git: a pasta do repositório que as verificações olham (padrão ~/projeto). */
    pasta: z.string().regex(/^~(\/[\w.-]+)*$/, 'use um caminho como "~/projeto"').optional(),
    /** JavaScript e HTML: módulos prontos que o código pode importar (mostrados no enunciado). */
    modulos: Modulos.optional(),
    /** sql: banco de exemplo (content/bancos/<banco>.sql) onde a consulta roda; sem ele, o banco começa vazio. */
    banco: Slug.optional(),
    /** sql: consulta que roda depois do código do aluno e da solução (exercícios de INSERT/UPDATE/CREATE…). */
    conferir: Texto.optional(),
    /** sql: SQL que muda os dados do banco; cada uma vira um caso oculto (pega a consulta que só serve para os dados do exemplo). */
    variacoes: z.array(Texto).min(1).optional(),
    /** teste-de-mesa: o programa em pseudocódigo. */
    algoritmo: Texto.optional(),
    /** teste-de-mesa: a entrada (stdin) do programa; estado: a entrada da visualização (como na cerca ```entrada). */
    entrada: Texto.optional(),
    /** teste-de-mesa: variáveis acompanhadas (e "condição"/"saída"); padrão: todas. */
    colunas: z.array(z.string().min(1)).optional(),
    /** tabela-verdade: a expressão (e, ou, nao, xou, ->, <->). */
    expressao: z.string().min(1).optional(),
    /** estado: id da visualização (src/visualizacao/registro.ts). */
    visualizacao: z.string().regex(/^[a-z0-9-]+$/).optional(),
    /** estado: as perguntas, uma por marco do gerador ("passada 2"); `campo` pergunta uma variável. */
    perguntas: z.array(z.object({
      marco: z.string().min(1),
      campo: z.string().min(1).optional(),
      desenho: z.number().int().min(0).optional(),
      texto: z.string().min(1).optional(),
    }).strict()).min(1).optional(),
  })
  .superRefine((ex, ctx) => {
    const erro = (campo: string, message: string) => ctx.addIssue({ code: 'custom', path: [campo], message });
    if (ex.correcao !== 'dom' && ex.correcao !== 'git' && ex.verificacoes) erro('verificacoes', '"verificacoes" só vale nas correções "dom" e "git"');
    for (const c of ['preparacao', 'pasta'] as const) if (ex.correcao !== 'git' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "git"`);
    for (const c of ['banco', 'conferir', 'variacoes'] as const) if (ex.correcao !== 'sql' && ex[c] !== undefined) erro(c, `"${c}" só vale na correção "sql"`);
    if (ex.correcao === 'sql') {
      if (ex.linguagens.join() !== 'sql') erro('linguagens', 'exercícios de sql são em ["sql"]');
      if (ex.solucao.sql === undefined) erro('solucao', 'falta a solução em sql');
      if (ex.testes.length) erro('testes', 'exercícios de sql comparam com a solução: use "variacoes", não "testes"');
      for (const c of ['verificacoes', 'algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "sql"`);
      }
      return;
    }
    if (ex.correcao === 'git') {
      if (!ex.verificacoes) erro('verificacoes', 'faltam as verificações');
      else if (!ex.verificacoes.some((v) => !v.oculto)) erro('verificacoes', 'precisa de pelo menos uma verificação visível');
      if (ex.verificacoes?.some((v) => v.largura !== undefined)) erro('verificacoes', '"largura" só vale na correção "dom"');
      if (ex.testes.length) erro('testes', 'exercícios de git usam "verificacoes", não "testes"');
      if (ex.linguagens.join() !== 'git') erro('linguagens', 'exercícios de git são em ["git"]');
      if (ex.solucao.git === undefined) erro('solucao', 'falta a solução (os comandos) em git');
      if (Object.keys(ex.codigoInicial).length) erro('codigoInicial', 'exercícios de git não têm código inicial (use "preparacao")');
      for (const c of ['algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas', 'modulos'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "git"`);
      }
      return;
    }
    if (ex.modulos && !ex.linguagens.every((l) => l === 'javascript' || l === 'html')) erro('modulos', '"modulos" só vale em JavaScript e HTML');
    if (ex.correcao === 'dom') {
      if (!ex.verificacoes) erro('verificacoes', 'faltam as verificações');
      else if (!ex.verificacoes.some((v) => !v.oculto)) erro('verificacoes', 'precisa de pelo menos uma verificação visível');
      if (ex.testes.length) erro('testes', 'exercícios de dom usam "verificacoes", não "testes"');
      if (ex.linguagens.join() !== 'html') erro('linguagens', 'exercícios de dom são em ["html"]');
      if (ex.solucao.html === undefined) erro('solucao', 'falta a solução em html');
      for (const c of ['algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas'] as const) {
        if (ex[c] !== undefined) erro(c, `"${c}" não vale na correção "dom"`);
      }
      return;
    }
    if (ex.correcao !== 'saida') {
      if (ex.testes.length) erro('testes', `exercícios de ${ex.correcao} não têm testes`);
      if (Object.keys(ex.solucao).length) erro('solucao', `exercícios de ${ex.correcao} não têm solução (a resposta é calculada)`);
      if (ex.correcao === 'teste-de-mesa' && !ex.algoritmo) erro('algoritmo', 'falta o programa do teste de mesa');
      if (ex.correcao === 'tabela-verdade' && !ex.expressao) erro('expressao', 'falta a expressão');
      if (ex.correcao === 'estado' && !ex.visualizacao) erro('visualizacao', 'falta o id da visualização');
      if (ex.correcao === 'estado' && !ex.perguntas) erro('perguntas', 'faltam as perguntas');
      for (const c of ['algoritmo', 'colunas'] as const) {
        if (ex.correcao !== 'teste-de-mesa' && ex[c] !== undefined) erro(c, `"${c}" só vale no teste de mesa`);
      }
      if (ex.entrada !== undefined && ex.correcao === 'tabela-verdade') erro('entrada', '"entrada" não vale na tabela-verdade');
      if (ex.correcao !== 'tabela-verdade' && ex.expressao !== undefined) erro('expressao', '"expressao" só vale na tabela-verdade');
      for (const c of ['visualizacao', 'perguntas'] as const) {
        if (ex.correcao !== 'estado' && ex[c] !== undefined) erro(c, `"${c}" só vale nos exercícios de estado`);
      }
      return;
    }
    for (const c of ['algoritmo', 'entrada', 'colunas', 'expressao', 'visualizacao', 'perguntas'] as const) {
      if (ex[c] !== undefined) erro(c, `"${c}" só vale nas correções especiais`);
    }
    if (!ex.testes.some((t) => !t.oculto)) {
      ctx.addIssue({ code: 'custom', path: ['testes'], message: 'precisa de pelo menos um caso visível' });
    }
    for (const l of ex.linguagens) {
      if (ex.solucao[l] === undefined) ctx.addIssue({ code: 'custom', path: ['solucao', l], message: `falta a solução em ${l}` });
    }
    for (const campo of ['solucao', 'codigoInicial'] as const) {
      for (const l of Object.keys(ex[campo]) as Linguagem[]) {
        if (!ex.linguagens.includes(l)) ctx.addIssue({ code: 'custom', path: [campo, l], message: `${l} não está em "linguagens"` });
      }
    }
  });
export type Exercicio = z.infer<typeof ExercicioSchema>;

/** content/.../<tópico>/exercicios.json */
export const ArquivoExerciciosSchema = z.strictObject({
  $schema: z.string().optional(),
  exercicios: z.array(ExercicioSchema).min(1),
});

export const TopicoSchema = z.strictObject({
  /** Nome da pasta do tópico: número de ordem + slug (ex.: "03-condicionais"). */
  pasta: z.string().regex(/^\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/, 'use o formato "03-nome-do-topico"'),
  titulo: z.string().min(1),
  resumo: z.string().min(1),
  /** Guia só de leitura (sem exercicios.json): a estação conta como completa quando a teoria é lida. */
  guia: z.boolean().optional(),
});
export type TopicoInfo = z.infer<typeof TopicoSchema>;

/** content/.../<trilha>/trilha.json */
export const TrilhaSchema = z.strictObject({
  $schema: z.string().optional(),
  titulo: z.string().min(1),
  descricao: z.string().min(1),
  /** Linguagem padrão dos blocos de código da teoria. */
  linguagem: LinguagemSchema,
  topicos: z.array(TopicoSchema).min(1),
});
export type TrilhaConteudo = z.infer<typeof TrilhaSchema>;

/** "03-condicionais" -> "condicionais" (o id que aparece na URL). */
export function idDoTopico(pasta: string): string {
  return pasta.replace(/^\d+-/, '');
}

/** Mensagem legível com o caminho de cada problema. */
export function formatarErroZod(e: z.ZodError): string {
  return e.issues.map((i) => `  • ${i.path.length ? i.path.join('.') : '(raiz)'}: ${i.message}`).join('\n');
}
