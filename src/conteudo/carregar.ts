// Carregamento do conteúdo no navegador. Cada arquivo de content/ vira um pedaço separado do
// bundle (import.meta.glob preguiçoso): a página só baixa a trilha/tópico que abriu.
import {
  ArquivoChamadosSchema, ArquivoExerciciosSchema, TrilhaSchema, formatarErroZod, idDoTopico,
  type Chamado, type Exercicio, type TopicoInfo, type TrilhaConteudo,
} from './schema';
import { lerTeoria, type BlocoTeoria } from './teoria';
import type { z } from 'zod';
import { pastaDaTrilha, trilhasJson } from './indice';

const exerciciosJson = import.meta.glob<unknown>('/content/**/exercicios.json', { import: 'default' });
const teorias = import.meta.glob<string>('/content/**/teoria.md', { query: '?raw', import: 'default' });


export interface Topico extends TopicoInfo {
  id: string;
  /** Posição na trilha (começa em 0). */
  ordem: number;
}

export interface Trilha extends Omit<TrilhaConteudo, 'topicos'> {
  id: string;
  topicos: Topico[];
}

function validar<S extends z.ZodType>(schema: S, dado: unknown, arquivo: string): z.output<S> {
  const r = schema.safeParse(dado);
  if (!r.success) throw new Error(`Conteúdo inválido em ${arquivo}:\n${formatarErroZod(r.error)}`);
  return r.data;
}

const cache = new Map<string, Promise<unknown>>();
function memo<T>(chave: string, f: () => Promise<T>): Promise<T> {
  let p = cache.get(chave) as Promise<T> | undefined;
  if (!p) {
    p = f();
    cache.set(chave, p);
    p.catch(() => cache.delete(chave));
  }
  return p;
}

function caminhoDe(trilhaId: string): string {
  const pasta = pastaDaTrilha.get(trilhaId);
  if (!pasta) throw new Error(`Trilha "${trilhaId}" não encontrada.`);
  return pasta;
}

export function carregarTrilha(trilhaId: string): Promise<Trilha> {
  return memo(`trilha:${trilhaId}`, async () => {
    const arquivo = `${caminhoDe(trilhaId)}/trilha.json`;
    const t = validar(TrilhaSchema, await trilhasJson[arquivo]!(), arquivo);
    return { ...t, id: trilhaId, topicos: t.topicos.map((tp, ordem) => ({ ...tp, id: idDoTopico(tp.pasta), ordem })) };
  });
}

export async function acharTopico(trilhaId: string, topicoId: string): Promise<{ trilha: Trilha; topico: Topico }> {
  const trilha = await carregarTrilha(trilhaId);
  const topico = trilha.topicos.find((t) => t.id === topicoId);
  if (!topico) throw new Error(`Tópico "${topicoId}" não encontrado na trilha ${trilha.titulo}.`);
  return { trilha, topico };
}

export function carregarExercicios(trilhaId: string, topico: Topico): Promise<Exercicio[]> {
  return memo(`ex:${trilhaId}/${topico.pasta}`, async () => {
    const arquivo = `${caminhoDe(trilhaId)}/${topico.pasta}/exercicios.json`;
    const carregar = exerciciosJson[arquivo];
    if (!carregar) return [];
    return validar(ArquivoExerciciosSchema, await carregar(), arquivo).exercicios;
  });
}

export function carregarTeoria(trilha: Trilha, topico: Topico): Promise<BlocoTeoria[]> {
  return memo(`teoria:${trilha.id}/${topico.pasta}`, async () => {
    const arquivo = `${caminhoDe(trilha.id)}/${topico.pasta}/teoria.md`;
    const carregar = teorias[arquivo];
    if (!carregar) return [];
    try {
      return lerTeoria(await carregar(), trilha.linguagem);
    } catch (e) {
      throw new Error(`Teoria inválida em ${arquivo}: ${e instanceof Error ? e.message : String(e)}`);
    }
  });
}

const problemasJson = import.meta.glob<unknown>('/content/problemas/problemas.json', { import: 'default' });

/** Problemas gerais (content/problemas/problemas.json), num pedaço separado do bundle. */
export function carregarProblemas(): Promise<Exercicio[]> {
  return memo('problemas', async () => {
    const arquivo = '/content/problemas/problemas.json';
    const carregar = problemasJson[arquivo];
    if (!carregar) return [];
    return validar(ArquivoExerciciosSchema, await carregar(), arquivo.slice(1)).exercicios;
  });
}

const chamadosJson = import.meta.glob<unknown>('/content/carreira/chamados.json', { import: 'default' });

/** Chamados do Modo Carreira (content/carreira/chamados.json). */
export function carregarChamados(): Promise<Chamado[]> {
  return memo('chamados', async () => {
    const arquivo = '/content/carreira/chamados.json';
    const carregar = chamadosJson[arquivo];
    if (!carregar) return [];
    return validar(ArquivoChamadosSchema, await carregar(), arquivo.slice(1)).chamados;
  });
}
