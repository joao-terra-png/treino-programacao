// Banco local (IndexedDB via Dexie): submissões, progresso, rascunhos, notas da teoria e onde o aluno parou.
import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'react';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { mesclar, type Backup, type Tabelas } from './backup';
import type { Lang } from '../runners/types';
import {
  comDicas, comSolucaoVista, comSubmissao, progressoVazio,
  type Local, type ProgressoExercicio, type Submissao,
} from './progresso';

export interface Rascunho {
  /** `${exercicioId}:${linguagem}` */
  chave: string;
  codigo: string;
  atualizadoEm: number;
}

export interface TeoriaVista {
  /** `${trilha}/${topico}` */
  chave: string;
  trilha: string;
  topico: string;
  vistaEm: number;
}

/** "Minhas notas" de um tópico da teoria (texto livre). */
export interface Nota {
  /** `${trilha}/${topico}` */
  chave: string;
  trilha: string;
  topico: string;
  texto: string;
  atualizadoEm: number;
}

/** Último lugar visitado, para o "Continuar de onde parei". */
export interface UltimoLugar {
  rota: string;
  titulo: string;
  contexto: string;
  em: number;
}

class BancoTreino extends Dexie {
  submissoes!: Table<Submissao, number>;
  progresso!: Table<ProgressoExercicio, string>;
  rascunhos!: Table<Rascunho, string>;
  teoria!: Table<TeoriaVista, string>;
  estado!: Table<{ chave: string; valor: unknown }, string>;
  notas!: Table<Nota, string>;

  constructor() {
    super('treino-programacao');
    this.version(1).stores({
      submissoes: '++id, exercicioId, trilha, [trilha+topico], veredito, criadoEm',
      progresso: 'exercicioId, trilha, [trilha+topico], atualizadoEm',
      rascunhos: 'chave',
      teoria: 'chave, trilha',
      estado: 'chave',
    });
    this.version(2).stores({ notas: 'chave, trilha' });
  }
}

export const db = new BancoTreino();

async function lerProgresso(local: Local): Promise<ProgressoExercicio> {
  return (await db.progresso.get(local.exercicioId)) ?? progressoVazio(local, Date.now());
}

export async function registrarSubmissao(
  local: Local,
  dados: { linguagem: Lang; codigo: string; resultado: ResultadoCorrecao; tempoGastoMs: number },
): Promise<ProgressoExercicio> {
  return db.transaction('rw', db.progresso, db.submissoes, async () => {
    const agora = Date.now();
    const anterior = await lerProgresso(local);
    const { resultado } = dados;
    const sub: Submissao = {
      ...local,
      linguagem: dados.linguagem,
      veredito: resultado.veredito,
      casosAprovados: resultado.casos.filter((c) => c.veredito === 'aceito').length,
      casosTotal: resultado.casos.length + resultado.naoExecutados,
      timeMs: resultado.timeMs,
      tempoGastoMs: Math.round(dados.tempoGastoMs),
      tentativa: anterior.tentativas + 1,
      dicasVistas: anterior.dicasVistas,
      viuSolucao: anterior.viuSolucao,
      codigo: dados.codigo,
      criadoEm: agora,
    };
    await db.submissoes.add(sub);
    const novo = comSubmissao(anterior, resultado.veredito, agora);
    await db.progresso.put(novo);
    return novo;
  });
}

export async function registrarDicas(local: Local, vistas: number): Promise<void> {
  await db.transaction('rw', db.progresso, async () => {
    const p = await lerProgresso(local);
    const novo = comDicas(p, vistas, Date.now());
    if (novo !== p) await db.progresso.put(novo);
  });
}

export async function registrarSolucaoVista(local: Local): Promise<void> {
  await db.transaction('rw', db.progresso, async () => {
    const p = await lerProgresso(local);
    const novo = comSolucaoVista(p, Date.now());
    if (novo !== p) await db.progresso.put(novo);
  });
}

export async function salvarRascunho(exercicioId: string, linguagem: Lang, codigo: string): Promise<void> {
  await db.rascunhos.put({ chave: `${exercicioId}:${linguagem}`, codigo, atualizadoEm: Date.now() });
}

export async function lerRascunho(exercicioId: string, linguagem: Lang): Promise<string | undefined> {
  return (await db.rascunhos.get(`${exercicioId}:${linguagem}`))?.codigo;
}

export async function apagarRascunho(exercicioId: string, linguagem: Lang): Promise<void> {
  await db.rascunhos.delete(`${exercicioId}:${linguagem}`);
}

export async function registrarTeoriaVista(trilha: string, topico: string): Promise<void> {
  await db.teoria.put({ chave: `${trilha}/${topico}`, trilha, topico, vistaEm: Date.now() });
}

export async function lerNota(trilha: string, topico: string): Promise<string> {
  return (await db.notas.get(`${trilha}/${topico}`))?.texto ?? '';
}

/** Nota vazia é apagada (não vira linha no backup nem arquivo no zip). */
export async function salvarNota(trilha: string, topico: string, texto: string): Promise<void> {
  const chave = `${trilha}/${topico}`;
  if (texto.trim()) await db.notas.put({ chave, trilha, topico, texto, atualizadoEm: Date.now() });
  else await db.notas.delete(chave);
}

export async function registrarLugar(lugar: Omit<UltimoLugar, 'em'>): Promise<void> {
  await db.estado.put({ chave: 'ultimoLugar', valor: { ...lugar, em: Date.now() } satisfies UltimoLugar });
}

export async function lerUltimoLugar(): Promise<UltimoLugar | undefined> {
  return (await db.estado.get('ultimoLugar'))?.valor as UltimoLugar | undefined;
}

// ---------- backup (exportar/importar) ----------

export async function lerTabelas(): Promise<Tabelas> {
  return db.transaction('r', [db.submissoes, db.progresso, db.rascunhos, db.teoria, db.estado, db.notas], async () => ({
    submissoes: await db.submissoes.toArray(),
    progresso: await db.progresso.toArray(),
    rascunhos: await db.rascunhos.toArray(),
    teoria: await db.teoria.toArray(),
    estado: await db.estado.toArray(),
    notas: await db.notas.toArray(),
  }));
}

/**
 * Grava um backup. "mesclar" junta com os dados deste aparelho (ver mesclar em backup.ts);
 * "substituir" apaga tudo daqui antes. Devolve quantas submissões entraram.
 */
export async function importarBackup(b: Backup, modo: 'mesclar' | 'substituir'): Promise<{ submissoesNovas: number }> {
  return db.transaction('rw', [db.submissoes, db.progresso, db.rascunhos, db.teoria, db.estado, db.notas], async () => {
    const local = await lerTabelas();
    const dados = modo === 'mesclar' ? mesclar(local, b.dados) : b.dados;
    await Promise.all([db.submissoes.clear(), db.progresso.clear(), db.rascunhos.clear(), db.teoria.clear(), db.estado.clear(), db.notas.clear()]);
    await db.submissoes.bulkAdd(dados.submissoes);
    await db.progresso.bulkPut(dados.progresso);
    await db.rascunhos.bulkPut(dados.rascunhos);
    await db.teoria.bulkPut(dados.teoria);
    await db.estado.bulkPut(dados.estado);
    await db.notas.bulkPut(dados.notas);
    return { submissoesNovas: dados.submissoes.length - (modo === 'mesclar' ? local.submissoes.length : 0) };
  });
}

/** Linguagem escolhida por último nos exercícios que aceitam várias (problemas gerais). */
export async function lerLinguagemPreferida(): Promise<Lang | undefined> {
  return (await db.estado.get('linguagemPreferida'))?.valor as Lang | undefined;
}

export async function salvarLinguagemPreferida(lang: Lang): Promise<void> {
  await db.estado.put({ chave: 'linguagemPreferida', valor: lang });
}

/**
 * Consulta reativa: refaz quando os dados mudam (liveQuery do Dexie).
 * Devolve undefined enquanto carrega.
 */
export function useConsulta<T>(consulta: () => Promise<T>, deps: unknown[]): T | undefined {
  const [valor, setValor] = useState<T>();
  useEffect(() => {
    const sub = liveQuery(consulta).subscribe({ next: setValor, error: (e: unknown) => console.error(e) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return valor;
}
