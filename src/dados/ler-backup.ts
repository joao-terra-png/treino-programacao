// Validação de um arquivo de backup importado (zod). Separado de backup.ts para o zod só ser baixado
// na página de estatísticas/dados.
import { z } from 'zod';
import { FORMATO_BACKUP, VERSAO_BACKUP, type Backup } from './backup.ts';

// Validação do arquivo importado: confere o que as telas usam e deixa passar campos extras
// (um backup de uma versão mais nova do site continua importável).
const Veredito = z.enum(['aceito', 'resposta_errada', 'compile_error', 'runtime_error', 'timeout']);
const Linguagem = z.enum(['python', 'c', 'cpp', 'csharp', 'pseudocodigo', 'javascript', 'html', 'git', 'sql', 'riscv', 'digital', 'verilog', 'circuito', 'arduino']);
const LocalSchema = { trilha: z.string(), topico: z.string(), exercicioId: z.string(), titulo: z.string() };
const SubmissaoSchema = z.looseObject({
  ...LocalSchema,
  id: z.number().optional(),
  linguagem: Linguagem,
  veredito: Veredito,
  casosAprovados: z.number(),
  casosTotal: z.number(),
  timeMs: z.number(),
  tempoGastoMs: z.number(),
  tentativa: z.number(),
  dicasVistas: z.number(),
  viuSolucao: z.boolean(),
  codigo: z.string(),
  criadoEm: z.number(),
});
const ProgressoSchema = z.looseObject({
  ...LocalSchema,
  tentativas: z.number(),
  resolvido: z.boolean(),
  resolvidoEm: z.number().optional(),
  tentativasAteResolver: z.number().optional(),
  dicasVistas: z.number(),
  viuSolucao: z.boolean(),
  viuSolucaoAntes: z.boolean(),
  ultimoVeredito: Veredito.optional(),
  atualizadoEm: z.number(),
});
const BackupSchema = z.object({
  formato: z.literal(FORMATO_BACKUP),
  versao: z.number().int().min(1).max(VERSAO_BACKUP),
  exportadoEm: z.string(),
  dados: z.object({
    submissoes: z.array(SubmissaoSchema).default([]),
    progresso: z.array(ProgressoSchema).default([]),
    rascunhos: z.array(z.looseObject({ chave: z.string(), codigo: z.string(), atualizadoEm: z.number() })).default([]),
    teoria: z.array(z.looseObject({ chave: z.string(), trilha: z.string(), topico: z.string(), vistaEm: z.number() })).default([]),
    estado: z.array(z.looseObject({ chave: z.string(), valor: z.unknown() })).default([]),
    notas: z.array(z.looseObject({ chave: z.string(), trilha: z.string(), topico: z.string(), texto: z.string(), atualizadoEm: z.number() })).default([]),
  }),
});

/** Lê o texto de um arquivo de backup. Lança um Error com a explicação em português. */
export function lerBackup(texto: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new Error('O arquivo não é um JSON válido.');
  }
  if (!json || typeof json !== 'object' || (json as { formato?: unknown }).formato !== FORMATO_BACKUP) {
    throw new Error('Este arquivo não é um backup do Treino de Programação.');
  }
  const versao = (json as { versao?: unknown }).versao;
  if (typeof versao === 'number' && versao > VERSAO_BACKUP) {
    throw new Error('Este backup foi feito por uma versão mais nova do site. Atualize a página e tente de novo.');
  }
  const r = BackupSchema.safeParse(json);
  if (!r.success) {
    const i = r.error.issues[0]!;
    throw new Error(`Backup inválido em ${i.path.join('.') || '(raiz)'}: ${i.message}`);
  }
  return r.data as Backup;
}
