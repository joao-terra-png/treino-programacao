// Cálculo das estatísticas (funções puras, testadas em estatisticas.test.ts). Tudo sai das submissões
// e do progresso gravados pelo Dexie, então cobre qualquer trilha nova sem mudar nada aqui.
import type { Veredito } from '../conteudo/correcao.ts';
import type { Local, ProgressoExercicio, Submissao } from './progresso.ts';

// ---------- dias (no fuso do aluno) ----------

/** "2026-12-08" no horário local. */
export function chaveDia(t: number | Date): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function inicioDoDia(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Soma dias no calendário local (não 24 h fixas: o horário de verão não desalinha os dias). */
export function somarDias(t: number, dias: number): number {
  const d = new Date(t);
  d.setDate(d.getDate() + dias);
  return d.getTime();
}

// ---------- grupos (por trilha, linguagem, tópico) ----------

export interface Grupo {
  chave: string;
  submissoes: number;
  aceitas: number;
  /** aceitas / submissões (0..1). */
  taxaAcerto: number;
  /** Exercícios diferentes enviados. */
  tentados: number;
  /** Exercícios com pelo menos um envio aceito. */
  resolvidos: number;
  /** Média de envios até o primeiro aceito, entre os resolvidos (null se nenhum). */
  mediaTentativas: number | null;
}

/** Agrupa as submissões por uma chave. O resultado sai ordenado pela chave. */
export function agrupar(subs: Submissao[], chave: (s: Submissao) => string): Grupo[] {
  const grupos = new Map<string, Submissao[]>();
  for (const s of ordenarPorData(subs)) {
    const k = chave(s);
    let g = grupos.get(k);
    if (!g) grupos.set(k, (g = []));
    g.push(s);
  }
  return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, lista]) => {
    const porExercicio = new Map<string, Submissao[]>();
    for (const s of lista) {
      let e = porExercicio.get(s.exercicioId);
      if (!e) porExercicio.set(s.exercicioId, (e = []));
      e.push(s);
    }
    const ate: number[] = [];
    for (const e of porExercicio.values()) {
      const i = e.findIndex((s) => s.veredito === 'aceito');
      if (i >= 0) ate.push(i + 1);
    }
    const aceitas = lista.filter((s) => s.veredito === 'aceito').length;
    return {
      chave: k,
      submissoes: lista.length,
      aceitas,
      taxaAcerto: aceitas / lista.length,
      tentados: porExercicio.size,
      resolvidos: ate.length,
      mediaTentativas: ate.length ? ate.reduce((a, b) => a + b, 0) / ate.length : null,
    };
  });
}

export const porTrilha = (s: Submissao) => s.trilha;
export const porLinguagem = (s: Submissao) => s.linguagem;
export const porTopico = (s: Submissao) => `${s.trilha}/${s.topico}`;

function ordenarPorData<T extends { criadoEm: number }>(subs: T[]): T[] {
  return [...subs].sort((a, b) => a.criadoEm - b.criadoEm);
}

// ---------- erros ----------

export type TipoErro = Exclude<Veredito, 'aceito'>;
export const TIPOS_ERRO: TipoErro[] = ['resposta_errada', 'compile_error', 'runtime_error', 'timeout'];

export function distribuicaoErros(subs: Submissao[]): Record<TipoErro, number> {
  const r: Record<TipoErro, number> = { resposta_errada: 0, compile_error: 0, runtime_error: 0, timeout: 0 };
  for (const s of subs) if (s.veredito !== 'aceito') r[s.veredito]++;
  return r;
}

// ---------- atividade e sequência de dias ----------

/** Envios por dia ("AAAA-MM-DD" -> quantidade). */
export function atividadePorDia(subs: { criadoEm: number }[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of subs) {
    const k = chaveDia(s.criadoEm);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

/**
 * Sequência de dias com atividade. A atual termina hoje ou ontem (hoje ainda dá tempo de manter);
 * a maior é a mais longa de todas.
 */
export function sequencias(dias: Iterable<string>, agora: number): { atual: number; maior: number } {
  const set = new Set(dias);
  let maior = 0;
  for (const d of set) {
    // Só começa a contar no primeiro dia de cada sequência.
    if (set.has(chaveDia(somarDias(diaParaData(d), -1)))) continue;
    let n = 1;
    let t = diaParaData(d);
    while (set.has(chaveDia((t = somarDias(t, 1))))) n++;
    maior = Math.max(maior, n);
  }
  let atual = 0;
  let t = inicioDoDia(agora);
  if (!set.has(chaveDia(t))) t = somarDias(t, -1);
  while (set.has(chaveDia(t))) {
    atual++;
    t = somarDias(t, -1);
  }
  return { atual, maior };
}

function diaParaData(chave: string): number {
  const [a, m, d] = chave.split('-').map(Number);
  return new Date(a!, m! - 1, d!).getTime();
}

export interface CelulaCalendario {
  dia: string;
  quantidade: number;
  /** Dia depois de hoje (a última semana fica incompleta). */
  futuro: boolean;
}

/**
 * Grade do calendário estilo GitHub: `semanas` colunas de domingo a sábado, terminando na semana de hoje.
 */
export function gradeCalendario(atividade: Map<string, number>, agora: number, semanas = 53): CelulaCalendario[][] {
  const hoje = inicioDoDia(agora);
  const domingo = somarDias(hoje, -new Date(hoje).getDay());
  const primeiro = somarDias(domingo, -7 * (semanas - 1));
  const colunas: CelulaCalendario[][] = [];
  for (let s = 0; s < semanas; s++) {
    const coluna: CelulaCalendario[] = [];
    for (let d = 0; d < 7; d++) {
      const t = somarDias(primeiro, s * 7 + d);
      const dia = chaveDia(t);
      coluna.push({ dia, quantidade: atividade.get(dia) ?? 0, futuro: t > hoje });
    }
    colunas.push(coluna);
  }
  return colunas;
}

// ---------- tópicos mais fracos ----------

/**
 * Tópicos com pior taxa de acerto, entre os que têm envios suficientes para a taxa dizer algo.
 * Desempate: mais exercícios tentados e não resolvidos primeiro.
 */
export function topicosMaisFracos(grupos: Grupo[], minimoEnvios = 3, limite = 5): Grupo[] {
  return grupos
    .filter((g) => g.submissoes >= minimoEnvios && (g.taxaAcerto < 0.75 || g.resolvidos < g.tentados))
    .sort((a, b) => a.taxaAcerto - b.taxaAcerto || (b.tentados - b.resolvidos) - (a.tentados - a.resolvidos))
    .slice(0, limite);
}

// ---------- "Revisar hoje": repetição espaçada simples ----------

/**
 * Caixas de Leitner: cada acerto na data da revisão sobe uma caixa; um erro depois de já ter
 * resolvido volta para a primeira. Intervalo (em dias) até a próxima revisão em cada caixa.
 */
export const INTERVALOS = [1, 3, 7, 16, 35, 75];

export interface ItemRevisao extends Local {
  /** "pendente": tentou e ainda não acertou; "revisao": já resolveu e chegou a hora de refazer. */
  motivo: 'pendente' | 'revisao';
  /** Pendente: último envio. Revisão: quando a revisão venceu. */
  desde: number;
  /** Caixa atual (só nas revisões). */
  caixa: number;
}

export interface EstadoRevisao {
  resolvido: boolean;
  caixa: number;
  /** Quando revisar (início do dia). */
  proxima: number;
  ultimoEnvio: number;
}

/** Caixa do primeiro acerto: de primeira e sem ajuda vai mais longe; com solução vista recomeça. */
function caixaInicial(s: Submissao): number {
  if (s.viuSolucao || s.tentativa > 3) return 0;
  if (s.tentativa === 1 && s.dicasVistas === 0) return 2;
  return 1;
}

/** Estado de um exercício a partir das suas submissões (qualquer ordem). */
export function estadoRevisao(subs: Submissao[]): EstadoRevisao {
  let resolvido = false;
  let caixa = 0;
  let proxima = 0;
  let ultimoEnvio = 0;
  for (const s of ordenarPorData(subs)) {
    ultimoEnvio = s.criadoEm;
    const dia = inicioDoDia(s.criadoEm);
    if (s.veredito === 'aceito') {
      if (!resolvido) {
        resolvido = true;
        caixa = caixaInicial(s);
      } else if (dia >= proxima) {
        // Revisão feita na data (ou atrasada): sobe uma caixa. Antes da data não conta.
        caixa = Math.min(caixa + 1, INTERVALOS.length - 1);
      } else {
        continue;
      }
      proxima = somarDias(dia, INTERVALOS[caixa]!);
    } else if (resolvido) {
      caixa = 0;
      proxima = somarDias(dia, INTERVALOS[0]!);
    }
  }
  return { resolvido, caixa, proxima, ultimoEnvio };
}

/**
 * O que revisar hoje: primeiro os exercícios tentados e não resolvidos (mais recentes primeiro),
 * depois as revisões vencidas (mais atrasadas primeiro).
 */
export function revisarHoje(subs: Submissao[], agora: number): ItemRevisao[] {
  const porExercicio = new Map<string, Submissao[]>();
  for (const s of subs) {
    let e = porExercicio.get(s.exercicioId);
    if (!e) porExercicio.set(s.exercicioId, (e = []));
    e.push(s);
  }
  const fimDeHoje = somarDias(inicioDoDia(agora), 1);
  const pendentes: ItemRevisao[] = [];
  const revisoes: ItemRevisao[] = [];
  for (const lista of porExercicio.values()) {
    const ultima = lista.reduce((a, b) => (b.criadoEm > a.criadoEm ? b : a));
    const local: Local = { trilha: ultima.trilha, topico: ultima.topico, exercicioId: ultima.exercicioId, titulo: ultima.titulo };
    const e = estadoRevisao(lista);
    if (!e.resolvido) pendentes.push({ ...local, motivo: 'pendente', desde: e.ultimoEnvio, caixa: 0 });
    else if (e.proxima < fimDeHoje) revisoes.push({ ...local, motivo: 'revisao', desde: e.proxima, caixa: e.caixa });
  }
  pendentes.sort((a, b) => b.desde - a.desde);
  revisoes.sort((a, b) => a.desde - b.desde);
  return [...pendentes, ...revisoes];
}

// ---------- resumo ----------

export interface Resumo {
  submissoes: number;
  aceitas: number;
  taxaAcerto: number;
  tentados: number;
  resolvidos: number;
  /** Resolvidos sem ver a solução antes e sem dicas. */
  resolvidosSemAjuda: number;
  mediaTentativas: number | null;
  tempoGastoMs: number;
  diasAtivos: number;
}

export function resumo(subs: Submissao[], progresso: ProgressoExercicio[]): Resumo {
  const aceitas = subs.filter((s) => s.veredito === 'aceito').length;
  const resolvidos = progresso.filter((p) => p.resolvido);
  const ate = resolvidos.map((p) => p.tentativasAteResolver).filter((n): n is number => n !== undefined);
  return {
    submissoes: subs.length,
    aceitas,
    taxaAcerto: subs.length ? aceitas / subs.length : 0,
    tentados: progresso.filter((p) => p.tentativas > 0).length,
    resolvidos: resolvidos.length,
    resolvidosSemAjuda: resolvidos.filter((p) => !p.viuSolucaoAntes && p.dicasVistas === 0).length,
    mediaTentativas: ate.length ? ate.reduce((a, b) => a + b, 0) / ate.length : null,
    tempoGastoMs: subs.reduce((a, s) => a + s.tempoGastoMs, 0),
    diasAtivos: atividadePorDia(subs).size,
  };
}
