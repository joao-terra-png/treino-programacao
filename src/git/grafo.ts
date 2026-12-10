// Dados e layout do grafo de commits (o desenho fica em src/visualizacao/GrafoCommits.tsx).
// Layout em faixas, como o `git log --graph`: uma linha por commit (o mais novo em cima) e uma coluna por ramo
// "aberto"; o primeiro pai continua na coluna do filho, os outros pais de um merge abrem colunas novas.
import * as git from 'isomorphic-git';
import { estadoArquivos, gitdirDoRemoto, listarCommits, raizDoRepo, rotulos, type Rotulo } from './git.ts';
import type { Sessao } from './sessao.ts';

export interface NoCommit { oid: string; titulo: string; pais: string[]; rotulos: Rotulo[]; head: boolean }

export interface GrafoRepo {
  commits: NoCommit[];
  /** Ramo atual (null com o HEAD destacado ou num repositório bare). */
  ramo: string | null;
  /** Commits a mais que não couberam. */
  cortados: number;
}

const MAXIMO = 40;

/** Lê os commits alcançáveis por qualquer ramo, tag, ramo remoto, HEAD ou merge em andamento. */
export async function lerGrafo(s: Sessao, gitdir: string, remoto = false): Promise<GrafoRepo> {
  const o = { fs: s.fs, gitdir };
  const rot = await rotulos(o);
  let head: string | null = null;
  try { head = await git.resolveRef({ ...o, ref: 'HEAD' }); } catch { /* sem commits */ }
  const inicios = [...rot.keys()];
  if (head) inicios.unshift(head);
  try { inicios.push((await s.fs.promises.readFile(`${gitdir}/MERGE_HEAD`, 'utf8') as string).trim()); } catch { /* sem merge */ }
  const todos = await listarCommits(o, inicios);
  const ramo = (await git.currentBranch(o).catch(() => undefined)) ?? null;
  return {
    commits: todos.slice(0, MAXIMO).map(({ oid, commit }) => ({
      oid, titulo: commit.message.split('\n')[0] ?? '', pais: commit.parent,
      // No remoto (o "GitHub") não há área de trabalho: o HEAD de lá não interessa.
      rotulos: (rot.get(oid) ?? []).map((r): Rotulo => (remoto && r.tipo === 'head' ? { texto: r.texto.replace(/^HEAD -> /, ''), tipo: 'local' } : r)).filter((r) => !remoto || r.texto !== 'HEAD'),
      head: !remoto && oid === head,
    })),
    ramo: remoto ? null : ramo,
    cortados: Math.max(0, todos.length - MAXIMO),
  };
}

export type EstadoArquivo = 'salvo' | 'no stage' | 'modificado' | 'apagado' | 'não rastreado' | 'conflito';

export interface Painel {
  /** Pasta do repositório mostrado (~/projeto), ou null se não há repositório à vista. */
  repo: string | null;
  grafo: GrafoRepo | null;
  remoto: { nome: string; url: string; grafo: GrafoRepo } | null;
  arquivos: { caminho: string; estado: EstadoArquivo }[];
}

/** O que o painel ao lado do terminal mostra: o repositório da pasta atual (ou o do exercício), o remoto e os arquivos. */
export async function lerPainel(s: Sessao, pastaPadrao?: string): Promise<Painel> {
  const padrao = pastaPadrao ? s.abs(pastaPadrao) : null;
  const dir = raizDoRepo(s, s.cwd) ?? (padrao && s.fs.ehPasta(`${padrao}/.git`) ? padrao : null);
  if (!dir) return { repo: null, grafo: null, remoto: null, arquivos: [] };
  const gitdir = `${dir}/.git`;
  const grafo = await lerGrafo(s, gitdir);
  let remoto: Painel['remoto'] = null;
  for (const r of await git.listRemotes({ fs: s.fs, dir }).catch(() => [])) {
    const gd = gitdirDoRemoto(s, r.url, dir);
    if (gd) { remoto = { nome: r.remote, url: r.url, grafo: await lerGrafo(s, gd, true) }; break; }
  }
  const c = { s, fs: s.fs, dir, gitdir };
  const e = await estadoArquivos(c);
  const estado = new Map<string, EstadoArquivo>();
  for (const [p] of await git.statusMatrix({ fs: s.fs, dir })) estado.set(p, 'salvo');
  for (const x of e.preparados) estado.set(x.caminho, x.tipo === 'apagado' ? 'apagado' : 'no stage');
  for (const x of e.naoPreparados) estado.set(x.caminho, x.tipo === 'apagado' ? 'apagado' : 'modificado');
  for (const p of e.naoRastreados) estado.set(p, 'não rastreado');
  for (const p of e.conflitos) estado.set(p, 'conflito');
  return { repo: s.curto(dir), grafo, remoto, arquivos: [...estado].sort().map(([caminho, est]) => ({ caminho, estado: est })) };
}

export interface Aresta { de: string; para: string; c1: number; l1: number; c2: number; l2: number; primeiro: boolean }

/** Posição (linha, coluna) de cada commit e as arestas filho → pai. */
export function layoutCommits(commits: { oid: string; pais: string[] }[]) {
  const pos = new Map<string, { linha: number; coluna: number }>();
  const faixas: (string | null)[] = [];
  const livre = (evitar = -1) => {
    const k = faixas.findIndex((f, i) => f === null && i !== evitar);
    return k >= 0 ? k : faixas.push(null) - 1;
  };
  commits.forEach((cm, linha) => {
    let coluna = faixas.indexOf(cm.oid);
    if (coluna < 0) coluna = livre();
    // Outras faixas esperando este commit terminam aqui (ramos que convergem).
    faixas.forEach((f, i) => { if (f === cm.oid && i !== coluna) faixas[i] = null; });
    pos.set(cm.oid, { linha, coluna });
    faixas[coluna] = cm.pais[0] ?? null;
    for (const p of cm.pais.slice(1)) if (!faixas.includes(p)) faixas[livre(coluna)] = p;
  });
  const arestas: Aresta[] = [];
  for (const cm of commits) {
    const a = pos.get(cm.oid)!;
    cm.pais.forEach((p, i) => {
      const b = pos.get(p);
      if (b) arestas.push({ de: cm.oid, para: p, c1: a.coluna, l1: a.linha, c2: b.coluna, l2: b.linha, primeiro: i === 0 });
    });
  }
  const colunas = Math.max(1, ...[...pos.values()].map((p) => p.coluna + 1));
  return { pos, arestas, colunas };
}
