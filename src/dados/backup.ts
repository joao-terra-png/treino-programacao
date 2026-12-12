// Backup dos dados (exportar/importar JSON) e soluções aceitas em .zip. Funções puras, testadas em
// backup.test.ts; quem lê e grava no IndexedDB é db.ts. A validação do arquivo importado (zod) fica em
// ler-backup.ts, para o zod não entrar no pedaço principal (a tela inicial usa db.ts).
import type { ArquivoZip } from './zip.ts';
import type { ProgressoExercicio, Submissao } from './progresso.ts';
import type { Nota, Rascunho, TeoriaVista } from './db.ts';
import type { Lang } from '../runners/types.ts';
import { separarArquivos } from '../conteudo/arquivos.ts';

export const FORMATO_BACKUP = 'treino-programacao-backup';
/** 2: "Minhas notas" da teoria (Fase 8). Backups da versão 1 continuam importáveis (sem notas). */
export const VERSAO_BACKUP = 2;

export interface Tabelas {
  submissoes: Submissao[];
  progresso: ProgressoExercicio[];
  rascunhos: Rascunho[];
  teoria: TeoriaVista[];
  estado: { chave: string; valor: unknown }[];
  notas: Nota[];
}

export interface Backup {
  formato: typeof FORMATO_BACKUP;
  versao: number;
  exportadoEm: string;
  dados: Tabelas;
}

export function montarBackup(dados: Tabelas, agora = new Date()): Backup {
  return { formato: FORMATO_BACKUP, versao: VERSAO_BACKUP, exportadoEm: agora.toISOString(), dados };
}

// ---------- mesclar (trazer os dados de outro aparelho sem perder os daqui) ----------

/** Mesma submissão nos dois aparelhos (ex.: importar de novo um backup antigo). */
const chaveSubmissao = (s: Submissao) => `${s.exercicioId}|${s.linguagem}|${s.criadoEm}`;

function porChave<T>(lista: T[], chave: (x: T) => string): Map<string, T> {
  return new Map(lista.map((x) => [chave(x), x]));
}

/**
 * Junta o progresso de um exercício vindo de dois aparelhos. As contagens saem das submissões já
 * juntadas (sem contar duas vezes o que veio de um backup anterior); o resto é "o mais avançado".
 */
export function mesclarProgresso(a: ProgressoExercicio | undefined, b: ProgressoExercicio | undefined, subs: Submissao[]): ProgressoExercicio {
  if (!a || !b) return (a ?? b)!;
  const ordenadas = [...subs].sort((x, y) => x.criadoEm - y.criadoEm);
  const primeiroAceito = ordenadas.findIndex((s) => s.veredito === 'aceito');
  const novo = a.atualizadoEm >= b.atualizadoEm ? a : b;
  const resolvidoEm = [a.resolvidoEm, b.resolvidoEm].filter((t): t is number => t !== undefined);
  const ate = [a.tentativasAteResolver, b.tentativasAteResolver].filter((t): t is number => t !== undefined);
  const r: ProgressoExercicio = {
    ...novo,
    tentativas: Math.max(ordenadas.length, a.tentativas, b.tentativas),
    resolvido: a.resolvido || b.resolvido,
    dicasVistas: Math.max(a.dicasVistas, b.dicasVistas),
    viuSolucao: a.viuSolucao || b.viuSolucao,
    viuSolucaoAntes: a.viuSolucaoAntes || b.viuSolucaoAntes,
    atualizadoEm: Math.max(a.atualizadoEm, b.atualizadoEm),
  };
  const ultima = ordenadas.at(-1);
  if (ultima) r.ultimoVeredito = ultima.veredito;
  if (r.resolvido) {
    r.resolvidoEm = primeiroAceito >= 0 ? ordenadas[primeiroAceito]!.criadoEm : Math.min(...resolvidoEm);
    r.tentativasAteResolver = primeiroAceito >= 0 ? primeiroAceito + 1 : Math.min(...ate);
  }
  return r;
}

/** Une os dados locais com os importados. Os ids das submissões importadas são descartados (o banco gera outros). */
export function mesclar(local: Tabelas, importado: Tabelas): Tabelas {
  const subsLocais = porChave(local.submissoes, chaveSubmissao);
  const novasSubs = importado.submissoes
    .filter((s) => !subsLocais.has(chaveSubmissao(s)))
    .map(({ id: _id, ...s }) => s as Submissao);
  const submissoes = [...local.submissoes, ...novasSubs];

  const subsPorExercicio = new Map<string, Submissao[]>();
  for (const s of submissoes) {
    let l = subsPorExercicio.get(s.exercicioId);
    if (!l) subsPorExercicio.set(s.exercicioId, (l = []));
    l.push(s);
  }
  const progLocal = porChave(local.progresso, (p) => p.exercicioId);
  const progImportado = porChave(importado.progresso, (p) => p.exercicioId);
  const progresso = [...new Set([...progLocal.keys(), ...progImportado.keys()])].map((id) =>
    mesclarProgresso(progLocal.get(id), progImportado.get(id), subsPorExercicio.get(id) ?? []));

  const rascunhos = [...porChave([...local.rascunhos, ...importado.rascunhos].sort((x, y) => x.atualizadoEm - y.atualizadoEm), (r) => r.chave).values()];
  const teoria = [...porChave([...importado.teoria, ...local.teoria], (t) => t.chave).values()];
  // Notas: a editada por último vence (como os rascunhos).
  const notas = [...porChave([...local.notas, ...importado.notas].sort((x, y) => x.atualizadoEm - y.atualizadoEm), (n) => n.chave).values()];

  // Estado: o "último lugar" mais recente vence; as preferências locais ficam.
  const estado = porChave(local.estado, (e) => e.chave);
  for (const e of importado.estado) {
    const atual = estado.get(e.chave);
    if (!atual) estado.set(e.chave, e);
    else if (e.chave === 'ultimoLugar' && ((e.valor as { em?: number })?.em ?? 0) > ((atual.valor as { em?: number })?.em ?? 0)) estado.set(e.chave, e);
  }
  return { submissoes, progresso, rascunhos, teoria, estado: [...estado.values()], notas };
}

// ---------- soluções aceitas em .zip ----------

export const EXTENSAO: Record<Lang, string> = { python: 'py', c: 'c', cpp: 'cpp', csharp: 'cs', pseudocodigo: 'alg', javascript: 'js', html: 'html', git: 'sh', sql: 'sql', riscv: 's', digital: 'txt', verilog: 'sv', circuito: 'txt', arduino: 'ino' };

function cabecalho(s: Submissao): string {
  const d = new Date(s.criadoEm);
  const data = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const texto = `${s.titulo} (${s.trilha} / ${s.topico}) - aceito em ${data}, tentativa ${s.tentativa}`;
  if (s.linguagem === 'html') return `<!-- ${texto} -->\n`;
  if (s.linguagem === 'sql') return `-- ${texto}\n\n`;
  return ['python', 'git', 'riscv', 'digital', 'circuito'].includes(s.linguagem) ? `# ${texto}\n\n` : `// ${texto}\n\n`;
}

/**
 * A última solução aceita de cada exercício em cada linguagem, em pastas trilha/tópico
 * ("solucoes/python/lacos/py-lacos-01.py"; nos problemas gerais o tópico é a primeira tag).
 */
export function arquivosDasSolucoes(subs: Submissao[]): ArquivoZip[] {
  const ultimas = new Map<string, Submissao>();
  for (const s of subs) {
    if (s.veredito !== 'aceito') continue;
    const k = `${s.exercicioId}|${s.linguagem}`;
    const atual = ultimas.get(k);
    if (!atual || s.criadoEm > atual.criadoEm) ultimas.set(k, s);
  }
  return [...ultimas.values()]
    .flatMap((s) => {
      const base = `solucoes/${s.trilha}/${s.topico}/${s.exercicioId}`;
      // Vários arquivos: uma pasta com os arquivos (o cabeçalho vai no primeiro).
      const pacote = separarArquivos(s.codigo);
      if (pacote) return pacote.map((a, i) => ({ caminho: `${base}/${a.nome}`, conteudo: (i === 0 ? cabecalho(s) : '') + a.texto }));
      return [{ caminho: `${base}.${EXTENSAO[s.linguagem]}`, conteudo: cabecalho(s) + s.codigo }];
    })
    .sort((a, b) => a.caminho.localeCompare(b.caminho));
}

/** As notas da teoria como Markdown, em notas/trilha/tópico.md (vão junto no zip das soluções). */
export function arquivosDasNotas(notas: Nota[]): ArquivoZip[] {
  return notas
    .filter((n) => n.texto.trim())
    .map((n) => ({ caminho: `notas/${n.trilha}/${n.topico}.md`, conteudo: n.texto.endsWith('\n') ? n.texto : `${n.texto}\n` }))
    .sort((a, b) => a.caminho.localeCompare(b.caminho));
}
