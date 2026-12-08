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
export const LINGUAGENS = ['python', 'c', 'cpp', 'csharp'] as const;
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

export const ExercicioSchema = z
  .strictObject({
    id: Slug,
    titulo: z.string().min(1),
    /** Markdown. */
    enunciado: Texto,
    dificuldade: DificuldadeSchema,
    linguagens: z.array(LinguagemSchema).min(1),
    /** Assuntos (obrigatório nos problemas gerais; a primeira tag faz o papel do tópico nas estatísticas). */
    tags: z.array(TagSchema).default([]),
    codigoInicial: PorLinguagem.default({}),
    testes: z.array(CasoTesteSchema).min(1),
    /** Mostradas uma por vez, na ordem. */
    dicas: z.array(Texto).default([]),
    /** Solução de referência (uma por linguagem permitida). */
    solucao: PorLinguagem,
    /** A solução libera ao acertar ou depois de tantas submissões erradas. */
    tentativasParaSolucao: z.number().int().min(0).default(3),
    tempoLimiteMs: z.number().int().positive().max(30_000).default(5000),
    /** Tipo de correção. Por enquanto só comparação da saída; os tipos especiais chegam com as trilhas. */
    correcao: z.literal('saida').default('saida'),
  })
  .superRefine((ex, ctx) => {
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
