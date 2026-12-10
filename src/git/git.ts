// Os comandos `git` do terminal simulado, em cima do isomorphic-git (git de verdade: objetos, índice e refs reais).
// Mensagens em português, parecidas com as do git traduzido. O que o isomorphic-git não tem é montado aqui:
// diff, revert (cherry-pick de um commit "ao contrário"), reset, e os remotos locais (os objetos são copiados de
// uma pasta para a outra: o "GitHub" é a pasta /github, com repositórios bare).
import { Buffer } from 'buffer';
import * as git from 'isomorphic-git';
import { trechos } from './diff.ts';
import { ErroComando, Saida, type Sessao } from './sessao.ts';

// O isomorphic-git usa o Buffer global (que o navegador não tem).
(globalThis as { Buffer?: unknown }).Buffer ??= Buffer;

interface Ctx { s: Sessao; fs: Sessao['fs']; dir: string; gitdir: string }

const curto = (oid: string) => oid.slice(0, 7);
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function raizDoRepo(s: Sessao, de: string): string | null {
  for (let d = de; ; d = d.slice(0, d.lastIndexOf('/')) || '/') {
    if (s.fs.ehPasta(`${d === '/' ? '' : d}/.git`)) return d;
    if (d === '/') return null;
  }
}

/** Nome do ramo atual, ou o hash curto com o HEAD destacado; null num repositório sem commits e sem ramo. */
export async function ramoAtual(s: Sessao, dir: string): Promise<string | null> {
  const r = await git.currentBranch({ fs: s.fs, dir });
  if (r) return r;
  try { return curto(await git.resolveRef({ fs: s.fs, dir, ref: 'HEAD' })); } catch { return null; }
}

function contexto(s: Sessao): Ctx {
  const dir = raizDoRepo(s, s.cwd);
  if (!dir) throw new ErroComando('fatal: não é um repositório git (nem nenhuma das pastas acima)', 'use "git init" para criar um repositório aqui, ou "cd" para entrar na pasta do projeto');
  return { s, fs: s.fs, dir, gitdir: `${dir}/.git` };
}

// ------------------------------------------------------------------ opções

function opcoes(args: string[], comValor: string[] = []) {
  const flags = new Set<string>();
  const valores = new Map<string, string[]>();
  const pos: string[] = [];
  const pegar = (k: string, v: string | undefined) => {
    if (v === undefined) throw new ErroComando(`error: a opção '${k}' precisa de um valor`);
    valores.set(k, [...(valores.get(k) ?? []), v]);
  };
  let soCaminhos = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (soCaminhos) { pos.push(a); continue; }
    if (a === '--') { soCaminhos = true; flags.add('--'); continue; }
    const igual = /^(--[\w-]+)=(.*)$/.exec(a);
    if (igual) { pegar(igual[1]!, igual[2]!); continue; }
    if (comValor.includes(a)) { pegar(a, args[++i]); continue; }
    if (/^-[a-zA-Z]{2,}$/.test(a)) {
      const letras = [...a.slice(1)];
      letras.forEach((l, j) => {
        if (comValor.includes(`-${l}`) && j === letras.length - 1) pegar(`-${l}`, args[++i]);
        else flags.add(`-${l}`);
      });
      continue;
    }
    if (a.startsWith('-') && a.length > 1) { flags.add(a); continue; }
    pos.push(a);
  }
  return {
    pos,
    tem: (...n: string[]) => n.some((x) => flags.has(x)),
    valor: (...n: string[]) => n.map((x) => valores.get(x)).find(Boolean)?.at(-1),
    todos: (k: string) => valores.get(k) ?? [],
    flags,
  };
}

// ------------------------------------------------------------------ utilidades

function traduzir(e: unknown): Error {
  if (e instanceof ErroComando) return e;
  const err = e as { code?: string; data?: Record<string, unknown>; message?: string };
  switch (err.code) {
    case 'CheckoutConflictError':
    case 'CherryPickLocalChangesError': {
      const lista = (err.data?.filepaths as string[] | undefined) ?? [];
      return new ErroComando(`error: suas mudanças locais nos arquivos a seguir seriam sobrescritas:\n${lista.map((f) => `\t${f}`).join('\n')}\nAbortando`,
        'faça commit das mudanças (ou "git stash") antes de continuar');
    }
    case 'UnmergedPathsError':
      return new ErroComando('error: há arquivos com conflito não resolvido', 'edite os arquivos, apague os marcadores <<<<<<< ======= >>>>>>> e use "git add"');
    case 'NotFoundError':
      return new ErroComando(`fatal: não encontrado: ${String(err.data?.what ?? '')}`);
    case 'AlreadyExistsError':
      return new ErroComando(`fatal: já existe: ${String(err.data?.where ?? err.data?.noun ?? '')}`);
    case 'MergeNotSupportedError':
      return new ErroComando('fatal: este merge não é suportado pelo terminal simulado');
    case 'InvalidRefNameError':
      return new ErroComando(`fatal: '${String(err.data?.ref ?? '')}' não é um nome de ramo válido`, 'nomes não têm espaços nem caracteres como ~ ^ : ? * [');
  }
  return new ErroComando(`fatal: ${err.message ?? String(e)}`);
}

async function autor(c: Ctx) {
  const ler = async (k: string) => ((await git.getConfig({ fs: c.fs, dir: c.dir, path: k })) as string | undefined) ?? c.s.configGlobal.get(k);
  const name = await ler('user.name'), email = await ler('user.email');
  if (!name || !email) throw new ErroComando('Diga quem é você antes de fazer commits:\n\n  git config --global user.name "Seu Nome"\n  git config --global user.email "voce@exemplo.com"');
  c.s.relogio += 60;
  return { name, email, timestamp: c.s.relogio, timezoneOffset: 180 };
}

/** HEAD~2, main^, a1b2c3d, origin/main… → oid. */
export async function resolver(c: Pick<Ctx, 'fs' | 'gitdir'>, rev: string): Promise<string> {
  const m = /^(.*?)((?:[~^]\d*)*)$/.exec(rev)!;
  const base = !m[1] || m[1] === '@' ? 'HEAD' : m[1];
  const o = { fs: c.fs, gitdir: c.gitdir };
  let oid: string;
  try {
    oid = await git.resolveRef({ ...o, ref: base });
  } catch {
    try {
      if (!/^[0-9a-f]{4,40}$/.test(base)) throw new Error();
      oid = await git.expandOid({ ...o, oid: base });
    } catch {
      throw new ErroComando(base === 'HEAD'
        ? 'fatal: o ramo atual ainda não tem nenhum commit'
        : `fatal: argumento ambíguo '${rev}': revisão desconhecida ou caminho fora da árvore de trabalho`);
    }
  }
  for (const [, op, n] of m[2]!.matchAll(/([~^])(\d*)/g)) {
    const k = n === '' ? 1 : Number(n);
    if (op === '~') {
      for (let i = 0; i < k; i++) oid = await paiDe(o, oid, 0, rev);
    } else if (k > 0) oid = await paiDe(o, oid, k - 1, rev);
  }
  return oid;
}

async function paiDe(o: { fs: Ctx['fs']; gitdir: string }, oid: string, i: number, rev: string) {
  const { commit } = await git.readCommit({ ...o, oid });
  const p = commit.parent[i];
  if (!p) throw new ErroComando(`fatal: argumento ambíguo '${rev}': esse commit não tem tantos pais`);
  return p;
}

const ARQ = { mergeHead: 'MERGE_HEAD', mergeMsg: 'MERGE_MSG', conflitos: 'LC_CONFLITOS' };

async function lerGit(c: Ctx, nome: string): Promise<string | null> {
  const p = `${c.gitdir}/${nome}`;
  return c.fs.existe(p) ? ((await c.fs.promises.readFile(p, 'utf8')) as string) : null;
}
async function escreverGit(c: Ctx, nome: string, texto: string | null) {
  const p = `${c.gitdir}/${nome}`;
  if (texto === null) { if (c.fs.existe(p)) await c.fs.promises.unlink(p); } else await c.fs.promises.writeFile(p, texto);
}
async function conflitos(c: Ctx): Promise<string[]> {
  return ((await lerGit(c, ARQ.conflitos)) ?? '').split('\n').filter(Boolean);
}
async function fimDoMerge(c: Ctx) {
  for (const n of Object.values(ARQ)) await escreverGit(c, n, null);
}

export interface EstadoArquivos {
  preparados: { caminho: string; tipo: 'novo arquivo' | 'modificado' | 'apagado' }[];
  naoPreparados: { caminho: string; tipo: 'modificado' | 'apagado' }[];
  naoRastreados: string[];
  conflitos: string[];
}

/** O que o `git status` mostra, a partir do statusMatrix (HEAD × área de trabalho × stage). */
export async function estadoArquivos(c: Ctx): Promise<EstadoArquivos> {
  const emConflito = await conflitos(c);
  const r: EstadoArquivos = { preparados: [], naoPreparados: [], naoRastreados: [], conflitos: emConflito };
  const matriz = await git.statusMatrix({ fs: c.fs, dir: c.dir });
  for (const [caminho, head, trab, stage] of matriz) {
    if (emConflito.includes(caminho)) continue;
    if (!head && !stage) { if (trab) r.naoRastreados.push(caminho); continue; }
    if (!head && stage) r.preparados.push({ caminho, tipo: 'novo arquivo' });
    else if (head && !stage) r.preparados.push({ caminho, tipo: 'apagado' });
    else if (stage !== 1) r.preparados.push({ caminho, tipo: 'modificado' });
    if (stage && !trab) r.naoPreparados.push({ caminho, tipo: 'apagado' });
    else if (stage && ((stage === 1 && trab === 2) || stage === 3)) r.naoPreparados.push({ caminho, tipo: 'modificado' });
  }
  return r;
}

const temMudancas = (e: EstadoArquivos) => e.preparados.length + e.naoPreparados.length + e.conflitos.length > 0;

/** Commits alcançáveis a partir dos oids, do mais novo para o mais velho (pais sempre depois dos filhos). */
export async function listarCommits(o: { fs: Ctx['fs']; gitdir: string }, oids: string[], limite = 500) {
  const vistos = new Map<string, git.CommitObject>();
  const fila = [...new Set(oids)];
  while (fila.length && vistos.size < limite) {
    const oid = fila.shift()!;
    if (vistos.has(oid)) continue;
    try {
      const { commit } = await git.readCommit({ ...o, oid });
      vistos.set(oid, commit);
      fila.push(...commit.parent);
    } catch { /* objeto que este repositório não tem (ex.: remoto ainda não buscado) */ }
  }
  // Ordem topológica: entre os commits sem filhos pendentes, o mais novo primeiro.
  const filhos = new Map<string, number>();
  for (const cm of vistos.values()) for (const p of cm.parent) if (vistos.has(p)) filhos.set(p, (filhos.get(p) ?? 0) + 1);
  const prontos = [...vistos.keys()].filter((k) => !filhos.get(k));
  const ordem: { oid: string; commit: git.CommitObject }[] = [];
  while (prontos.length) {
    prontos.sort((a, b) => vistos.get(b)!.committer.timestamp - vistos.get(a)!.committer.timestamp || (a < b ? -1 : 1));
    const oid = prontos.shift()!;
    const commit = vistos.get(oid)!;
    ordem.push({ oid, commit });
    for (const p of commit.parent) {
      if (!vistos.has(p)) continue;
      const n = filhos.get(p)! - 1;
      filhos.set(p, n);
      if (!n) prontos.push(p);
    }
  }
  return ordem;
}

async function alcancaveis(o: { fs: Ctx['fs']; gitdir: string }, oid: string): Promise<Set<string>> {
  return new Set((await listarCommits(o, [oid], 5000)).map((x) => x.oid));
}

export interface Rotulo { texto: string; tipo: 'head' | 'local' | 'remoto' | 'tag' }

/** Rótulos de cada commit: "HEAD -> main", "origin/main", "tag: v1". */
export async function rotulos(c: Pick<Ctx, 'fs' | 'gitdir'>): Promise<Map<string, Rotulo[]>> {
  const o = { fs: c.fs, gitdir: c.gitdir };
  const mapa = new Map<string, Rotulo[]>();
  const por = (oid: string, texto: string, tipo: Rotulo['tipo']) => mapa.set(oid, [...(mapa.get(oid) ?? []), { texto, tipo }]);
  const atual = await git.currentBranch(o).catch(() => undefined);
  let head: string | null = null;
  try { head = await git.resolveRef({ ...o, ref: 'HEAD' }); } catch { /* sem commits */ }
  if (head && !atual) por(head, 'HEAD', 'head');
  for (const b of await git.listBranches(o)) {
    const oid = await git.resolveRef({ ...o, ref: `refs/heads/${b}` }).catch(() => null);
    if (oid) por(oid, b === atual ? `HEAD -> ${b}` : b, b === atual ? 'head' : 'local');
  }
  for (const r of await git.listRemotes(o).catch(() => [])) {
    for (const b of await git.listBranches({ ...o, remote: r.remote })) {
      if (b === 'HEAD') continue;
      const oid = await git.resolveRef({ ...o, ref: `refs/remotes/${r.remote}/${b}` }).catch(() => null);
      if (oid) por(oid, `${r.remote}/${b}`, 'remoto');
    }
  }
  for (const t of await git.listTags(o)) {
    const oid = await git.resolveRef({ ...o, ref: `refs/tags/${t}` }).catch(() => null);
    if (oid) por(oid, `tag: ${t}`, 'tag');
  }
  // "HEAD -> main" primeiro, como no git.
  for (const [k, v] of mapa) mapa.set(k, v.sort((a, b) => Number(b.tipo === 'head') - Number(a.tipo === 'head')));
  return mapa;
}

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function data(t: { timestamp: number; timezoneOffset: number }): string {
  const d = new Date((t.timestamp - t.timezoneOffset * 60) * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  const fuso = -t.timezoneOffset;
  return `${DIAS[d.getUTCDay()]} ${MESES[d.getUTCMonth()]} ${d.getUTCDate()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} ${d.getUTCFullYear()} ${fuso < 0 ? '-' : '+'}${p(Math.abs(fuso) / 60 | 0)}${p(Math.abs(fuso) % 60)}`;
}

function mostrarCommit(s: Saida, oid: string, cm: git.CommitObject, rot: Rotulo[] | undefined, umaLinha: boolean) {
  const deco = rot?.length ? ` (${rot.map((r) => r.texto).join(', ')})` : '';
  const titulo = cm.message.split('\n')[0] ?? '';
  if (umaLinha) { s.out(`${curto(oid)}${deco} ${titulo}`, 'amarelo'); return; }
  s.out(`commit ${oid}${deco}`, 'amarelo');
  if (cm.parent.length > 1) s.out(`Merge: ${cm.parent.map(curto).join(' ')}`);
  s.out(`Autor: ${cm.author.name} <${cm.author.email}>`);
  s.out(`Data:  ${data(cm.author)}`);
  s.out('');
  for (const l of cm.message.replace(/\n+$/, '').split('\n')) s.out(`    ${l}`);
  s.out('');
}

type Fonte = { commit: string } | 'stage' | 'trabalho';

/** Conteúdo de cada arquivo de um commit, do stage ou da área de trabalho. */
async function conteudos(c: Ctx, fonte: Fonte): Promise<Map<string, string>> {
  const mapa = new Map<string, string>();
  const arvore = fonte === 'stage' ? git.STAGE() : fonte === 'trabalho' ? git.WORKDIR() : git.TREE({ ref: fonte.commit });
  const dec = new TextDecoder();
  await git.walk({
    fs: c.fs, dir: c.dir, gitdir: c.gitdir, trees: [arvore],
    map: async (caminho, [e]) => {
      if (!e || caminho === '.') return true;
      if ((await e.type()) !== 'blob') return true;
      if (fonte === 'trabalho') {
        const b = await e.content();
        mapa.set(caminho, b ? dec.decode(b) : '');
      } else {
        const oid = await e.oid();
        const { blob } = await git.readBlob({ fs: c.fs, gitdir: c.gitdir, oid });
        mapa.set(caminho, dec.decode(blob));
      }
      return true;
    },
  });
  return mapa;
}

function mostrarDiff(s: Saida, a: Map<string, string>, b: Map<string, string>, filtro: string[]) {
  const caminhos = [...new Set([...a.keys(), ...b.keys()])].sort()
    .filter((p) => !filtro.length || filtro.some((f) => p === f || p.startsWith(`${f.replace(/\/$/, '')}/`) || f === '.'));
  for (const p of caminhos) {
    const x = a.get(p), y = b.get(p);
    if (x === y) continue;
    s.out(`diff --git a/${p} b/${p}`, 'amarelo');
    if (x === undefined) s.out('novo arquivo');
    if (y === undefined) s.out('arquivo apagado');
    s.out(`--- ${x === undefined ? '/dev/null' : `a/${p}`}`);
    s.out(`+++ ${y === undefined ? '/dev/null' : `b/${p}`}`);
    for (const l of trechos(x ?? '', y ?? '')) s.out(l, l.startsWith('@@') ? 'ciano' : l[0] === '+' ? 'verde' : l[0] === '-' ? 'vermelho' : 'saida');
  }
}

// ------------------------------------------------------------------ remotos

/** URL do remoto → pasta do repositório (gitdir). github.com vira a pasta /github. */
export function gitdirDoRemoto(s: Sessao, url: string, base: string): string | null {
  const m = /^(?:https?:\/\/github\.com\/|git@github\.com:)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url);
  const caminho = m ? `/github/${m[1]}/${m[2]}.git` : url.startsWith('/') || url.startsWith('~') ? s.abs(url) : s.abs(`${base}/${url}`);
  if (s.fs.ehPasta(`${caminho}/.git`)) return `${caminho}/.git`;
  if (s.fs.existe(`${caminho}/HEAD`) && s.fs.ehPasta(`${caminho}/objects`)) return caminho;
  return null;
}

async function copiarObjetos(fs: Ctx['fs'], de: string, para: string) {
  for (const d of fs.filhos(`${de}/objects`)) {
    if (!/^[0-9a-f]{2}$/.test(d)) continue;
    for (const f of fs.filhos(`${de}/objects/${d}`)) {
      const destino = `${para}/objects/${d}/${f}`;
      if (fs.existe(destino)) continue;
      fs.criarPastas(`${para}/objects/${d}`);
      await fs.promises.writeFile(destino, await fs.promises.readFile(`${de}/objects/${d}/${f}`));
    }
  }
}

async function remotoDe(c: Ctx, nome: string): Promise<{ url: string; gitdir: string }> {
  const url = (await git.getConfig({ fs: c.fs, dir: c.dir, path: `remote.${nome}.url` })) as string | undefined;
  if (!url) throw new ErroComando(`fatal: '${nome}' não parece ser um repositório remoto`, 'veja os remotos com "git remote -v"; adicione com "git remote add origin <url>"');
  const gitdir = gitdirDoRemoto(c.s, url, c.dir);
  if (!gitdir) throw new ErroComando(`fatal: repositório '${url}' não encontrado`);
  return { url, gitdir };
}

async function buscar(c: Ctx, s: Saida, nome: string) {
  const r = await remotoDe(c, nome);
  await copiarObjetos(c.fs, r.gitdir, c.gitdir);
  const linhas: string[] = [];
  for (const b of await git.listBranches({ fs: c.fs, gitdir: r.gitdir })) {
    const novo = await git.resolveRef({ fs: c.fs, gitdir: r.gitdir, ref: `refs/heads/${b}` });
    const ref = `refs/remotes/${nome}/${b}`;
    const velho = await git.resolveRef({ fs: c.fs, gitdir: c.gitdir, ref }).catch(() => null);
    if (velho === novo) continue;
    await git.writeRef({ fs: c.fs, gitdir: c.gitdir, ref, value: novo, force: true });
    linhas.push(velho ? `   ${curto(velho)}..${curto(novo)}  ${b} -> ${nome}/${b}` : ` * [novo ramo]      ${b} -> ${nome}/${b}`);
  }
  if (linhas.length) { s.out(`De ${r.url}`); for (const l of linhas) s.out(l); }
  return r;
}

async function upstream(c: Ctx, ramo: string): Promise<{ remoto: string; ramo: string } | null> {
  const remoto = (await git.getConfig({ fs: c.fs, dir: c.dir, path: `branch.${ramo}.remote` })) as string | undefined;
  const merge = (await git.getConfig({ fs: c.fs, dir: c.dir, path: `branch.${ramo}.merge` })) as string | undefined;
  return remoto && merge ? { remoto, ramo: merge.replace(/^refs\/heads\//, '') } : null;
}

async function definirUpstream(c: Ctx, ramo: string, remoto: string, outro = ramo) {
  await git.setConfig({ fs: c.fs, dir: c.dir, path: `branch.${ramo}.remote`, value: remoto });
  await git.setConfig({ fs: c.fs, dir: c.dir, path: `branch.${ramo}.merge`, value: `refs/heads/${outro}` });
}

// ------------------------------------------------------------------ merge (também usado pelo pull)

async function precisaDeRamo(c: Ctx): Promise<string> {
  const ramo = await git.currentBranch({ fs: c.fs, dir: c.dir });
  if (!ramo) throw new ErroComando('fatal: você está com o HEAD destacado (fora de um ramo)', 'volte para um ramo com "git switch main"');
  return ramo;
}

async function mesclar(c: Ctx, s: Saida, theirs: string, nome: string, o: { ff: boolean; ffOnly: boolean; mensagem?: string }): Promise<void> {
  const ours = await precisaDeRamo(c);
  if (await lerGit(c, ARQ.mergeHead)) throw new ErroComando('fatal: você ainda não terminou o merge anterior (há conflitos)', 'resolva os conflitos, "git add" e "git commit" — ou desista com "git merge --abort"');
  const antes = await resolver(c, 'HEAD');
  const theirsOid = await resolver(c, theirs);
  const estado = await estadoArquivos(c);
  const soltosAntes = new Set(estado.naoRastreados);
  if (estado.preparados.length || estado.naoPreparados.length) {
    throw new ErroComando('error: suas mudanças locais seriam sobrescritas pelo merge.\nAbortando', 'faça commit das mudanças (ou "git stash") antes do merge');
  }
  const mensagem = o.mensagem ?? `Merge branch '${nome}'`;
  const quem = await autor(c);
  try {
    const r = await git.merge({
      fs: c.fs, dir: c.dir, ours, theirs, fastForward: o.ff, fastForwardOnly: o.ffOnly,
      abortOnConflict: false, author: quem, committer: quem, message: mensagem,
    });
    if (r.alreadyMerged) { s.out('Já está atualizado.'); return; }
    await git.checkout({ fs: c.fs, dir: c.dir, ref: ours });
    if (r.fastForward) { s.out(`Atualizando ${curto(antes)}..${curto(theirsOid)}`); s.out('Fast-forward'); }
    else s.out("Merge feito pela estratégia 'ort'.");
  } catch (e) {
    const err = e as { code?: string; data?: { filepaths?: string[]; bothModified?: string[]; deleteByUs?: string[]; deleteByTheirs?: string[] } };
    if (err.code === 'FastForwardError') throw new ErroComando('fatal: não é possível fazer fast-forward (os ramos divergiram)', 'tire o --ff-only para criar um commit de merge');
    if (err.code !== 'MergeConflictError') throw traduzir(e);
    const d = err.data ?? {};
    const lista = [...new Set([...(d.bothModified ?? []), ...(d.deleteByUs ?? []), ...(d.deleteByTheirs ?? []), ...(d.filepaths ?? [])])].sort();
    await escreverGit(c, ARQ.mergeHead, `${theirsOid}\n`);
    await escreverGit(c, ARQ.mergeMsg, mensagem);
    await escreverGit(c, ARQ.conflitos, lista.join('\n'));
    // O que o merge juntou sem conflito já vai para o stage, como no git (a pasta estava limpa antes do merge).
    const depois = await estadoArquivos(c);
    for (const x of depois.naoPreparados) {
      if (lista.includes(x.caminho)) continue;
      if (x.tipo === 'apagado') await git.remove({ fs: c.fs, dir: c.dir, filepath: x.caminho });
      else await git.add({ fs: c.fs, dir: c.dir, filepath: x.caminho });
    }
    for (const p of depois.naoRastreados) if (!soltosAntes.has(p) && !lista.includes(p)) await git.add({ fs: c.fs, dir: c.dir, filepath: p });
    for (const f of lista) {
      // O isomorphic-git marca o nosso lado com o nome do ramo; o git mostra "HEAD".
      const p = `${c.dir}/${f}`;
      if (c.fs.existe(p)) await c.fs.promises.writeFile(p, ((await c.fs.promises.readFile(p, 'utf8')) as string).replace(/^<<<<<<< .*$/gm, '<<<<<<< HEAD'));
      s.out(`Mesclagem automática de ${f}`);
      s.out(`CONFLITO (conteúdo): conflito de mesclagem em ${f}`, 'vermelho');
    }
    throw new ErroComando('A mesclagem automática falhou; corrija os conflitos e faça commit do resultado.',
      'abra o arquivo (nano), escolha o que fica, apague as linhas <<<<<<< ======= >>>>>>> e depois "git add" + "git commit"');
  }
}

// ------------------------------------------------------------------ comandos

type Cmd = (s: Sessao, args: string[], out: Saida) => Promise<void>;

const COMANDOS: Record<string, Cmd> = {
  async init(s, args, out) {
    const o = opcoes(args, ['-b', '--initial-branch']);
    const dir = s.abs(o.pos[0] ?? '.');
    s.fs.criarPastas(dir);
    const bare = o.tem('--bare');
    const gitdir = bare ? dir : `${dir}/.git`;
    const existia = s.fs.existe(`${gitdir}/HEAD`);
    await git.init({ fs: s.fs, dir, bare, defaultBranch: o.valor('-b', '--initial-branch') ?? 'main' });
    out.out(`${existia ? 'Repositório Git existente reiniciado' : `Repositório Git${bare ? ' bare' : ''} vazio iniciado`} em ${gitdir}/`);
  },

  async config(s, args, out) {
    const o = opcoes(args);
    const global = o.tem('--global');
    if (o.tem('--list', '-l')) {
      if (global || !raizDoRepo(s, s.cwd)) for (const [k, v] of s.configGlobal) out.out(`${k}=${v}`);
      else {
        const c = contexto(s);
        const texto = (await lerGit(c, 'config')) ?? '';
        out.out(texto.trim());
      }
      return;
    }
    const [chave, ...valor] = o.pos;
    if (!chave || !/^[\w-]+(\.[\w-]+)+$/.test(chave)) throw new ErroComando('use: git config [--global] user.name "Seu Nome"');
    if (global) {
      if (valor.length) s.configGlobal.set(chave, valor.join(' '));
      else if (s.configGlobal.has(chave)) out.out(s.configGlobal.get(chave)!);
      return;
    }
    const c = contexto(s);
    if (valor.length) { await git.setConfig({ fs: c.fs, dir: c.dir, path: chave, value: valor.join(' ') }); return; }
    const v = (await git.getConfig({ fs: c.fs, dir: c.dir, path: chave })) ?? s.configGlobal.get(chave);
    if (v !== undefined) out.out(String(v));
  },

  async status(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    const e = await estadoArquivos(c);
    if (o.tem('-s', '--short')) {
      const linhas = new Map<string, [string, string]>();
      const marca = (p: string, i: number, l: string) => { const v = linhas.get(p) ?? [' ', ' ']; v[i] = l; linhas.set(p, v); };
      for (const x of e.preparados) marca(x.caminho, 0, x.tipo === 'novo arquivo' ? 'A' : x.tipo === 'apagado' ? 'D' : 'M');
      for (const x of e.naoPreparados) marca(x.caminho, 1, x.tipo === 'apagado' ? 'D' : 'M');
      for (const p of e.conflitos) out.out(`UU ${p}`, 'vermelho');
      for (const [p, [a, b]] of [...linhas].sort()) out.out(`${a}${b} ${p}`, b !== ' ' ? 'vermelho' : 'verde');
      for (const p of e.naoRastreados) out.out(`?? ${p}`, 'vermelho');
      return;
    }
    const ramo = await git.currentBranch({ fs: c.fs, dir: c.dir });
    let head: string | null = null;
    try { head = await resolver(c, 'HEAD'); } catch { /* sem commits */ }
    out.out(ramo ? `No ramo ${ramo}` : `HEAD destacado em ${curto(head ?? '')}`);
    if (ramo && head) {
      const up = await upstream(c, ramo);
      const ref = up && `${up.remoto}/${up.ramo}`;
      const remoto = ref && await git.resolveRef({ fs: c.fs, gitdir: c.gitdir, ref: `refs/remotes/${ref}` }).catch(() => null);
      if (ref && remoto) {
        const a = await alcancaveis(c, head), b = await alcancaveis(c, remoto);
        const frente = [...a].filter((x) => !b.has(x)).length, atras = [...b].filter((x) => !a.has(x)).length;
        if (!frente && !atras) out.out(`Seu ramo está atualizado com '${ref}'.`);
        else if (frente && !atras) { out.out(`Seu ramo está à frente de '${ref}' por ${plural(frente, 'commit', 'commits')}.`); out.out('  (use "git push" para publicar seus commits locais)', 'dica'); }
        else if (!frente) { out.out(`Seu ramo está atrás de '${ref}' por ${plural(atras, 'commit', 'commits')} e pode ser atualizado com fast-forward.`); out.out('  (use "git pull" para atualizar seu ramo local)', 'dica'); }
        else { out.out(`Seu ramo e '${ref}' divergiram:\ncada um tem commits que o outro não tem (${frente} e ${atras}).`); out.out('  (use "git pull" para mesclar o ramo remoto no seu)', 'dica'); }
      }
    }
    if (!head) out.out('\nAinda não há commits');
    if (e.conflitos.length) {
      out.out('\nVocê tem caminhos não mesclados.');
      out.out('  (corrija os conflitos e rode "git commit")\n  (use "git merge --abort" para desistir do merge)', 'dica');
      out.out('\nCaminhos não mesclados:');
      out.out('  (use "git add <arquivo>..." para marcar como resolvido)', 'dica');
      for (const p of e.conflitos) out.out(`\tmodificado por ambos:  ${p}`, 'vermelho');
    } else if (await lerGit(c, ARQ.mergeHead)) {
      out.out('\nTodos os conflitos foram resolvidos, mas o merge ainda não terminou.');
      out.out('  (use "git commit" para concluir o merge)', 'dica');
    }
    if (e.preparados.length) {
      out.out('\nMudanças a serem submetidas:');
      out.out(`  (use "git restore --staged <arquivo>..." para tirar do stage)`, 'dica');
      for (const x of e.preparados) out.out(`\t${`${x.tipo}:`.padEnd(15)} ${x.caminho}`, 'verde');
    }
    if (e.naoPreparados.length) {
      out.out('\nMudanças não preparadas para commit:');
      out.out('  (use "git add <arquivo>..." para atualizar o que será submetido)\n  (use "git restore <arquivo>..." para descartar mudanças na área de trabalho)', 'dica');
      for (const x of e.naoPreparados) out.out(`\t${`${x.tipo}:`.padEnd(15)} ${x.caminho}`, 'vermelho');
    }
    if (e.naoRastreados.length) {
      out.out('\nArquivos não rastreados:');
      out.out('  (use "git add <arquivo>..." para incluí-los no que será submetido)', 'dica');
      for (const p of e.naoRastreados) out.out(`\t${p}`, 'vermelho');
    }
    if (!temMudancas(e) && !(await lerGit(c, ARQ.mergeHead))) {
      out.out(e.naoRastreados.length ? '\nnada adicionado para submeter, mas há arquivos não rastreados (use "git add" para rastreá-los)'
        : head ? '\nnada para submeter, árvore de trabalho limpa' : '\nnada para submeter (crie/copie arquivos e use "git add" para rastreá-los)');
    }
  },

  async add(s, args) {
    const c = contexto(s);
    const o = opcoes(args);
    const alvos = o.tem('-A', '--all') && !o.pos.length ? ['.'] : o.pos;
    if (!alvos.length) throw new ErroComando('Nada especificado, nada adicionado.', 'talvez você quisesse "git add ." (tudo) ou "git add arquivo.txt"');
    let emConflito = await conflitos(c);
    const ignorados: string[] = [];
    for (const alvo of alvos) {
      const caminho = relativo(c, alvo);
      const filtro = caminho === '' ? undefined : [caminho];
      const linhas = await git.statusMatrix({ fs: c.fs, dir: c.dir, ...(filtro ? { filepaths: filtro } : {}) });
      const exato = linhas.some(([p]) => p === caminho || caminho === '' || p.startsWith(`${caminho}/`));
      if (!exato) {
        if (s.fs.existe(`${c.dir}/${caminho}`) && await git.isIgnored({ fs: c.fs, dir: c.dir, filepath: caminho })) {
          if (o.tem('-f', '--force')) { await git.add({ fs: c.fs, dir: c.dir, filepath: caminho, force: true }); continue; }
          ignorados.push(caminho);
          continue;
        }
        if (!s.fs.existe(`${c.dir}/${caminho}`)) throw new ErroComando(`fatal: o caminho '${alvo}' não corresponde a nenhum arquivo`);
        continue;
      }
      for (const [p, head, trab, stage] of linhas) {
        if (trab === 0) { if (head || stage) await git.remove({ fs: c.fs, dir: c.dir, filepath: p }); }
        else if (!(head === 1 && trab === 1 && stage === 1)) await git.add({ fs: c.fs, dir: c.dir, filepath: p });
      }
      // Marca como resolvidos os conflitos dentro do alvo.
      const resolvidos = emConflito.filter((p) => caminho === '' || p === caminho || p.startsWith(`${caminho}/`));
      for (const p of resolvidos) {
        if (s.fs.existe(`${c.dir}/${p}`)) await git.add({ fs: c.fs, dir: c.dir, filepath: p });
        else await git.remove({ fs: c.fs, dir: c.dir, filepath: p });
      }
      if (resolvidos.length) {
        emConflito = emConflito.filter((p) => !resolvidos.includes(p));
        await escreverGit(c, ARQ.conflitos, emConflito.join('\n'));
      }
    }
    if (ignorados.length) {
      throw new ErroComando(`Os caminhos a seguir são ignorados por um dos seus arquivos .gitignore:\n${ignorados.join('\n')}`, 'use "git add -f" se você realmente quer adicioná-los');
    }
  },

  async rm(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    if (!o.pos.length) throw new ErroComando('use: git rm [--cached] arquivo');
    for (const alvo of o.pos) {
      const p = relativo(c, alvo);
      const arquivos = (await git.listFiles({ fs: c.fs, dir: c.dir })).filter((f) => f === p || f.startsWith(`${p}/`));
      if (!arquivos.length) throw new ErroComando(`fatal: o caminho '${alvo}' não corresponde a nenhum arquivo rastreado`);
      if (arquivos.some((f) => f !== p) && !o.tem('-r')) throw new ErroComando(`fatal: não removendo '${alvo}' recursivamente sem -r`);
      for (const f of arquivos) {
        await git.remove({ fs: c.fs, dir: c.dir, filepath: f });
        if (!o.tem('--cached') && s.fs.existe(`${c.dir}/${f}`)) await s.fs.promises.unlink(`${c.dir}/${f}`);
        out.out(`rm '${f}'`);
      }
    }
  },

  async commit(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args, ['-m', '--message']);
    const msgs = o.todos('-m').concat(o.todos('--message'));
    const emMerge = await lerGit(c, ARQ.mergeHead);
    const amend = o.tem('--amend');
    let mensagem = msgs.join('\n\n');
    if (!mensagem && emMerge && o.tem('--no-edit')) mensagem = (await lerGit(c, ARQ.mergeMsg)) ?? 'Merge';
    if (!mensagem && amend && o.tem('--no-edit')) mensagem = (await git.readCommit({ fs: c.fs, gitdir: c.gitdir, oid: await resolver(c, 'HEAD') })).commit.message;
    if (!mensagem) {
      throw new ErroComando('error: falta a mensagem do commit', emMerge
        ? 'use git commit -m "mensagem" (ou git commit --no-edit para aceitar "Merge branch ...")'
        : 'use git commit -m "mensagem" (este terminal não abre o editor de mensagens)');
    }
    if (o.tem('-a', '--all')) {
      const e = await estadoArquivos(c);
      for (const x of e.naoPreparados) {
        if (x.tipo === 'apagado') await git.remove({ fs: c.fs, dir: c.dir, filepath: x.caminho });
        else await git.add({ fs: c.fs, dir: c.dir, filepath: x.caminho });
      }
    }
    const e = await estadoArquivos(c);
    if (e.conflitos.length) throw new ErroComando('error: não é possível fazer commit: há arquivos com conflito não resolvido', 'resolva cada arquivo e marque com "git add arquivo"');
    let head: string | null = null;
    try { head = await resolver(c, 'HEAD'); } catch { /* primeiro commit */ }
    if (!e.preparados.length && !emMerge && !amend && !o.tem('--allow-empty')) {
      out.out(e.naoPreparados.length ? 'nenhuma mudança adicionada ao commit (use "git add" e/ou "git commit -a")'
        : e.naoRastreados.length ? 'nada adicionado ao commit, mas há arquivos não rastreados (use "git add" para rastreá-los)'
          : 'nada para submeter, árvore de trabalho limpa');
      throw new ErroComando('', undefined);
    }
    const quem = await autor(c);
    let oid: string;
    try {
      oid = await git.commit({
        fs: c.fs, dir: c.dir, message: mensagem, author: quem, committer: quem, amend,
        ...(emMerge && head ? { parent: [head, emMerge.trim()] } : {}),
      });
    } catch (err) { throw traduzir(err); }
    if (emMerge) await fimDoMerge(c);
    const ramo = (await git.currentBranch({ fs: c.fs, dir: c.dir })) ?? 'HEAD destacado';
    out.out(`[${ramo}${head || amend ? '' : ' (commit raiz)'} ${curto(oid)}] ${mensagem.split('\n')[0]}`);
    const n = e.preparados.length;
    if (n) out.out(` ${plural(n, 'arquivo alterado', 'arquivos alterados')}`);
  },

  async log(s, args, out) {
    const c = contexto(s);
    const numero = args.find((a) => /^-\d+$/.test(a));
    const o = opcoes(args.filter((a) => a !== numero), ['-n', '--max-count', '--author']);
    const max = Number(numero?.slice(1) ?? o.valor('-n', '--max-count') ?? Infinity);
    // Como no diff: o que for revisão conhecida é revisão; o resto é caminho (git log arquivo).
    const revs: string[] = [];
    const caminhos: string[] = [];
    for (const p of o.pos) {
      if (!caminhos.length && !o.flags.has('--') && await resolver(c, p).then(() => true, () => false)) revs.push(p);
      else caminhos.push(relativo(c, p));
    }
    let inicios: string[];
    if (o.tem('--all')) {
      const rot = await rotulos(c);
      inicios = [...rot.keys()];
      if (!inicios.length) throw new ErroComando(`fatal: o ramo atual '${(await ramoAtual(s, c.dir)) ?? 'main'}' ainda não tem nenhum commit`);
    } else {
      const rev = revs[0] ?? 'HEAD';
      try { inicios = [await resolver(c, rev)]; } catch (err) {
        if (rev !== 'HEAD') throw err;
        throw new ErroComando(`fatal: o ramo atual '${(await git.currentBranch({ fs: c.fs, dir: c.dir })) ?? 'main'}' ainda não tem nenhum commit`);
      }
    }
    const rot = await rotulos(c);
    const autor = o.valor('--author')?.toLowerCase();
    const patch = o.tem('-p', '--patch');
    let n = 0;
    for (const { oid, commit } of await listarCommits(c, inicios)) {
      if (n >= max) break;
      if (autor && !`${commit.author.name} <${commit.author.email}>`.toLowerCase().includes(autor)) continue;
      let antes: Map<string, string> | null = null, depois: Map<string, string> | null = null;
      if (caminhos.length || patch) {
        antes = commit.parent[0] ? await conteudos(c, { commit: commit.parent[0] }) : new Map<string, string>();
        depois = await conteudos(c, { commit: oid });
        const mexeu = (p: string) => [...new Set([...antes!.keys(), ...depois!.keys()])]
          .some((f) => (f === p || f.startsWith(`${p}/`)) && antes!.get(f) !== depois!.get(f));
        if (caminhos.length && !caminhos.some(mexeu)) continue;
      }
      n++;
      mostrarCommit(out, oid, commit, rot.get(oid), o.tem('--oneline'));
      if (patch && antes && depois && commit.parent.length < 2) { mostrarDiff(out, antes, depois, caminhos); out.out(''); }
    }
  },

  async show(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    // git show rev:caminho mostra o arquivo como estava naquele commit.
    const [, revArq, arq] = /^([^:]*):(.+)$/.exec(o.pos[0] ?? '') ?? [];
    if (arq !== undefined) {
      const arquivos = await conteudos(c, { commit: await resolver(c, revArq || 'HEAD') });
      const texto = arquivos.get(arq.replace(/^\.\//, ''));
      if (texto === undefined) throw new ErroComando(`fatal: o caminho '${arq}' não existe em '${revArq || 'HEAD'}'`);
      for (const l of texto.replace(/\n$/, '').split('\n')) out.out(l);
      return;
    }
    const oid = await resolver(c, o.pos[0] ?? 'HEAD');
    const { commit } = await git.readCommit({ fs: c.fs, gitdir: c.gitdir, oid });
    mostrarCommit(out, oid, commit, (await rotulos(c)).get(oid), false);
    if (commit.parent.length > 1) return;
    const antes = commit.parent[0] ? await conteudos(c, { commit: commit.parent[0] }) : new Map<string, string>();
    mostrarDiff(out, antes, await conteudos(c, { commit: oid }), []);
  },

  async diff(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    let revs: string[] = [];
    let caminhos: string[] = [];
    // Sem "--": o que for revisão conhecida é revisão; o resto é caminho.
    if (!o.flags.has('--')) {
      for (const p of o.pos) {
        if (!caminhos.length && (p.includes('..') || await resolver(c, p).then(() => true, () => false))) revs.push(...p.split('..').filter(Boolean));
        else caminhos.push(relativo(c, p));
      }
    } else {
      const k = args.indexOf('--');
      revs = opcoes(args.slice(0, k)).pos;
      caminhos = args.slice(k + 1).map((p) => relativo(c, p));
    }
    if (o.tem('--staged', '--cached')) {
      let head: string | null = null;
      try { head = await resolver(c, revs[0] ?? 'HEAD'); } catch { /* sem commits */ }
      mostrarDiff(out, head ? await conteudos(c, { commit: head }) : new Map(), await conteudos(c, 'stage'), caminhos);
      return;
    }
    if (revs.length >= 2) {
      mostrarDiff(out, await conteudos(c, { commit: await resolver(c, revs[0]!) }), await conteudos(c, { commit: await resolver(c, revs[1]!) }), caminhos);
      return;
    }
    const stage = await conteudos(c, 'stage');
    const trab = await conteudos(c, 'trabalho');
    const antes = revs.length ? await conteudos(c, { commit: await resolver(c, revs[0]!) }) : stage;
    // Só arquivos rastreados (no stage ou na revisão): os novos não aparecem no git diff.
    const depois = new Map([...trab].filter(([p]) => stage.has(p) || antes.has(p)));
    mostrarDiff(out, antes, depois, caminhos);
  },

  async branch(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    const fs = c.fs, dir = c.dir;
    const atual = await git.currentBranch({ fs, dir });
    if (o.tem('-d', '-D', '--delete')) {
      if (!o.pos.length) throw new ErroComando('fatal: diga o ramo a apagar');
      for (const nome of o.pos) {
        if (!(await git.listBranches({ fs, dir })).includes(nome)) throw new ErroComando(`error: ramo '${nome}' não encontrado`);
        if (nome === atual) throw new ErroComando(`error: não é possível apagar o ramo '${nome}': você está nele`, 'troque de ramo antes (git switch main)');
        const oid = await resolver(c, `refs/heads/${nome}`);
        if (!o.tem('-D')) {
          const head = await resolver(c, 'HEAD');
          if (head !== oid && !(await git.isDescendent({ fs, dir, oid: head, ancestor: oid, depth: -1 }))) {
            throw new ErroComando(`error: o ramo '${nome}' não foi totalmente mesclado`, `se você tem certeza de que quer apagá-lo (e perder esses commits), use "git branch -D ${nome}"`);
          }
        }
        await git.deleteBranch({ fs, dir, ref: nome });
        out.out(`Ramo ${nome} apagado (era ${curto(oid)}).`);
      }
      return;
    }
    if (o.tem('-m', '-M')) {
      const [a, b] = o.pos.length === 1 ? [atual, o.pos[0]] : o.pos;
      if (!a || !b) throw new ErroComando('use: git branch -m novo-nome');
      try { await git.renameBranch({ fs, dir, oldref: a, ref: b, checkout: a === atual }); } catch (e) { throw traduzir(e); }
      return;
    }
    if (o.pos.length) {
      const [nome, inicio] = o.pos;
      if ((await git.listBranches({ fs, dir })).includes(nome!)) throw new ErroComando(`fatal: já existe um ramo chamado '${nome}'`);
      let oid: string;
      try { oid = await resolver(c, inicio ?? 'HEAD'); } catch {
        throw new ErroComando(`fatal: nome de objeto inválido: '${inicio ?? atual ?? 'HEAD'}'`, inicio ? undefined : 'faça o primeiro commit antes de criar ramos');
      }
      try { await git.branch({ fs, dir, ref: nome!, object: oid }); } catch (e) { throw traduzir(e); }
      return;
    }
    const rot = o.tem('-v', '-vv') ? null : undefined;
    for (const b of await git.listBranches({ fs, dir })) {
      let extra = '';
      if (rot === null) {
        const oid = await resolver(c, `refs/heads/${b}`);
        const { commit } = await git.readCommit({ fs, gitdir: c.gitdir, oid });
        extra = ` ${curto(oid)} ${commit.message.split('\n')[0]}`;
      }
      out.out(`${b === atual ? '*' : ' '} ${b}${extra}`, b === atual ? 'verde' : 'saida');
    }
    if (o.tem('-a', '-r')) {
      for (const r of await git.listRemotes({ fs, dir })) {
        for (const b of await git.listBranches({ fs, dir, remote: r.remote })) if (b !== 'HEAD') out.out(`  remotes/${r.remote}/${b}`, 'vermelho');
      }
    }
  },

  async switch(s, args, out) {
    const o = opcoes(args, ['-c', '-C', '--create']);
    const novo = o.valor('-c', '-C', '--create');
    if (o.tem('--detach')) return trocar(s, o.pos[0] ?? '', out, { destacar: true });
    if (novo) return trocar(s, novo, out, { criar: true, inicio: o.pos[0] });
    if (!o.pos[0]) throw new ErroComando('fatal: diga o ramo (git switch nome) ou crie um (git switch -c nome)');
    if (o.pos[0] === '-') throw new ErroComando('este terminal não guarda o ramo anterior: diga o nome do ramo');
    return trocar(s, o.pos[0], out, { soRamo: true });
  },

  async checkout(s, args, out) {
    const o = opcoes(args, ['-b', '-B']);
    const novo = o.valor('-b', '-B');
    if (novo) return trocar(s, novo, out, { criar: true, inicio: o.pos[0] });
    const c = contexto(s);
    // checkout -- arquivo  /  checkout arquivo  (= git restore)
    const alvo = o.pos[0];
    if (!alvo) throw new ErroComando('use: git checkout ramo  ou  git checkout -- arquivo');
    const ehRev = !o.flags.has('--') && (await resolver(c, alvo).then(() => true, () => false) || (await git.listBranches({ fs: c.fs, dir: c.dir, remote: 'origin' }).catch((): string[] => [])).includes(alvo));
    if (!ehRev || o.pos.length > 1) {
      const caminhos = ehRev ? o.pos.slice(1) : o.pos;
      return restaurar(c, caminhos, ehRev ? alvo : undefined);
    }
    return trocar(s, alvo, out, {});
  },

  async restore(s, args) {
    const c = contexto(s);
    const o = opcoes(args, ['-s', '--source']);
    if (!o.pos.length) throw new ErroComando('fatal: diga os arquivos (git restore arquivo, ou git restore . para todos)');
    if (o.tem('-S', '--staged')) {
      let head: string | null = null;
      try { head = await resolver(c, o.valor('-s', '--source') ?? 'HEAD'); } catch { /* sem commits */ }
      for (const p of await caminhosDoAlvo(c, o.pos, 'stage')) {
        await git.resetIndex({ fs: c.fs, dir: c.dir, filepath: p, ...(head ? { ref: head } : {}) });
      }
      if (!o.tem('-W', '--worktree')) return;
    }
    return restaurar(c, o.pos, o.valor('-s', '--source'));
  },

  async reset(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    const modo = o.tem('--hard') ? 'hard' : o.tem('--soft') ? 'soft' : 'mixed';
    const [primeiro, ...resto] = o.pos;
    const ehRev = primeiro !== undefined && !o.flags.has('--') && await resolver(c, primeiro).then(() => true, () => false);
    // git reset arquivo  →  tira do stage
    if (primeiro !== undefined && (!ehRev || resto.length)) {
      let head: string | null = null;
      try { head = await resolver(c, ehRev ? primeiro : 'HEAD'); } catch { /* sem commits */ }
      for (const p of await caminhosDoAlvo(c, ehRev ? resto : o.pos, 'stage')) await git.resetIndex({ fs: c.fs, dir: c.dir, filepath: p, ...(head ? { ref: head } : {}) });
      return;
    }
    const alvo = await resolver(c, primeiro ?? 'HEAD');
    const ramo = await git.currentBranch({ fs: c.fs, dir: c.dir });
    const anterior = await resolver(c, 'HEAD');
    await git.writeRef({ fs: c.fs, gitdir: c.gitdir, ref: ramo ? `refs/heads/${ramo}` : 'HEAD', value: alvo, force: true });
    await fimDoMerge(c);
    if (modo === 'soft') return;
    if (modo === 'hard') {
      await apagarStageIntruso(c, alvo);
      try { await git.checkout({ fs: c.fs, dir: c.dir, ref: ramo ?? alvo, force: true }); } catch (e) { throw traduzir(e); }
      const { commit } = await git.readCommit({ fs: c.fs, gitdir: c.gitdir, oid: alvo });
      out.out(`HEAD agora está em ${curto(alvo)} ${commit.message.split('\n')[0]}`);
      return;
    }
    // mixed: o stage volta a ser o do commit; a área de trabalho fica como está.
    const caminhos = new Set([...(await conteudos(c, 'stage')).keys(), ...(await conteudos(c, { commit: alvo })).keys(), ...(await conteudos(c, { commit: anterior })).keys()]);
    for (const p of caminhos) await git.resetIndex({ fs: c.fs, dir: c.dir, filepath: p, ref: alvo });
    const e = await estadoArquivos(c);
    if (e.naoPreparados.length) {
      out.out('Mudanças fora do stage depois do reset:');
      for (const x of e.naoPreparados) out.out(`${x.tipo === 'apagado' ? 'D' : 'M'}\t${x.caminho}`);
    }
  },

  async revert(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    if (!o.pos[0]) throw new ErroComando('use: git revert <commit>  (ex.: git revert HEAD)');
    await precisaDeRamo(c);
    const oid = await resolver(c, o.pos[0]);
    const { commit } = await git.readCommit({ fs: c.fs, gitdir: c.gitdir, oid });
    if (commit.parent.length !== 1) {
      throw new ErroComando(commit.parent.length ? `error: o commit ${curto(oid)} é um merge` : `error: o commit ${curto(oid)} é o primeiro (não tem o que desfazer)`,
        commit.parent.length ? 'este terminal não reverte merges' : undefined);
    }
    const e = await estadoArquivos(c);
    if (e.preparados.length || e.naoPreparados.length) throw new ErroComando('error: suas mudanças locais seriam sobrescritas pelo revert', 'faça commit ou "git stash" antes');
    // Revert = aplicar o commit "ao contrário": um commit falso (árvore do pai, com o original como pai) e cherry-pick dele.
    const pai = await git.readCommit({ fs: c.fs, gitdir: c.gitdir, oid: commit.parent[0]! });
    const quem = await autor(c);
    const titulo = commit.message.split('\n')[0];
    const inverso = await git.writeCommit({
      fs: c.fs, gitdir: c.gitdir,
      commit: { tree: pai.commit.tree, parent: [oid], author: quem, committer: quem, message: `Revert "${titulo}"\n\nIsto reverte o commit ${oid}.\n` },
    });
    let novo: string;
    try {
      novo = await git.cherryPick({ fs: c.fs, dir: c.dir, oid: inverso, committer: quem });
    } catch (err) {
      if ((err as { code?: string }).code === 'MergeConflictError') {
        throw new ErroComando(`error: não foi possível reverter ${curto(oid)}: commits depois dele mexeram nas mesmas linhas`, 'neste terminal, desfaça à mão: edite o arquivo e faça um commit novo');
      }
      throw traduzir(err);
    }
    out.out(`[${await git.currentBranch({ fs: c.fs, dir: c.dir })} ${curto(novo)}] Revert "${titulo}"`);
  },

  async merge(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args, ['-m']);
    if (o.tem('--abort')) {
      if (!(await lerGit(c, ARQ.mergeHead))) throw new ErroComando('fatal: não há merge para abortar (MERGE_HEAD não existe)');
      try { await git.abortMerge({ fs: c.fs, dir: c.dir }); } catch (e) { throw traduzir(e); }
      await git.checkout({ fs: c.fs, dir: c.dir, ref: await precisaDeRamo(c), force: true });
      await fimDoMerge(c);
      return;
    }
    if (o.tem('--continue')) { await COMANDOS.commit!(s, ['--no-edit'], out); return; }
    const nome = o.pos[0];
    if (!nome) throw new ErroComando('fatal: diga o ramo para juntar (git merge nome-do-ramo)');
    await resolver(c, nome);
    await mesclar(c, out, nome, nome, { ff: !o.tem('--no-ff'), ffOnly: o.tem('--ff-only'), ...(o.valor('-m') ? { mensagem: o.valor('-m') } : {}) });
  },

  async stash(s, args, out) {
    const c = contexto(s);
    const [op = 'push', ...resto] = args;
    const o = opcoes(resto, ['-m', '--message']);
    const fs = c.fs, dir = c.dir;
    // O stash do isomorphic-git lê o autor da config do repositório.
    for (const k of ['user.name', 'user.email']) {
      if (!(await git.getConfig({ fs, dir, path: k }))) await git.setConfig({ fs, dir, path: k, value: c.s.configGlobal.get(k) ?? 'Aluno' });
    }
    const lista = async () => ((await git.stash({ fs, dir, op: 'list' })) as unknown as string[]) ?? [];
    if (op === 'list') {
      // Com -m o git mostra só "On ramo: mensagem"; o isomorphic-git acrescenta o commit de base.
      for (const m of await lista()) out.out(m.replace(/^(stash@\{\d+\}: On [^:]+: .*): [0-9a-f]{7} .*$/, '$1'));
      return;
    }
    if (op === 'push' || op === 'save' || op.startsWith('-')) {
      const e = await estadoArquivos(c);
      if (e.conflitos.length) throw new ErroComando('error: há conflitos não resolvidos; não dá para guardar no stash agora');
      if (!e.preparados.length && !e.naoPreparados.length) { out.out('Nenhuma mudança local para salvar'); return; }
      const ramo = (await git.currentBranch({ fs, dir })) ?? 'HEAD';
      const head = await resolver(c, 'HEAD');
      const { commit } = await git.readCommit({ fs, gitdir: c.gitdir, oid: head });
      const extra = op.startsWith('-') ? opcoes([op, ...resto], ['-m', '--message']).valor('-m', '--message') : o.valor('-m', '--message');
      const msg = `${extra ? `On ${ramo}: ${extra}` : `WIP on ${ramo}`}: ${curto(head)} ${commit.message.split('\n')[0]}`;
      await git.stash({ fs, dir, op: 'push', message: extra ? `On ${ramo}: ${extra}` : '' });
      out.out(`Diretório de trabalho e estado do índice salvos: ${msg}`);
      return;
    }
    const idx = Number(/stash@\{(\d+)\}/.exec(o.pos[0] ?? '')?.[1] ?? o.pos[0] ?? 0);
    const n = (await lista()).length;
    if (!n && op !== 'clear') throw new ErroComando('error: o stash está vazio (nenhuma entrada)');
    if (idx >= n && op !== 'clear') throw new ErroComando(`error: stash@{${idx}} não existe`);
    if (op === 'pop' || op === 'apply') {
      try { await git.stash({ fs, dir, op: 'apply', refIdx: idx }); } catch (e) { throw traduzir(e); }
      if (op === 'pop') { await git.stash({ fs, dir, op: 'drop', refIdx: idx }); out.out(`Descartado stash@{${idx}}`); }
      await COMANDOS.status!(s, ['-s'], out);
      return;
    }
    if (op === 'drop') { await git.stash({ fs, dir, op: 'drop', refIdx: idx }); out.out(`Descartado stash@{${idx}}`); return; }
    if (op === 'clear') { await git.stash({ fs, dir, op: 'clear' }); return; }
    throw new ErroComando(`error: subcomando do stash desconhecido: ${op}`, 'use git stash, git stash list, git stash pop, git stash apply ou git stash drop');
  },

  async tag(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    if (o.tem('-d')) {
      for (const t of o.pos) { await git.deleteTag({ fs: c.fs, dir: c.dir, ref: t }); out.out(`Tag '${t}' apagada`); }
      return;
    }
    if (!o.pos.length) { for (const t of await git.listTags({ fs: c.fs, dir: c.dir })) out.out(t); return; }
    const oid = await resolver(c, o.pos[1] ?? 'HEAD');
    try { await git.tag({ fs: c.fs, dir: c.dir, ref: o.pos[0]!, object: oid }); } catch (e) { throw traduzir(e); }
  },

  async remote(s, args, out) {
    const c = contexto(s);
    const [op, ...resto] = args.filter((a) => a !== '-v');
    const fs = c.fs, dir = c.dir;
    if (!op) {
      for (const r of await git.listRemotes({ fs, dir })) {
        if (args.includes('-v')) { out.out(`${r.remote}\t${r.url} (fetch)`); out.out(`${r.remote}\t${r.url} (push)`); } else out.out(r.remote);
      }
      return;
    }
    const [nome, url] = resto;
    if (op === 'add') {
      if (!nome || !url) throw new ErroComando('use: git remote add origin <url>');
      if ((await git.listRemotes({ fs, dir })).some((r) => r.remote === nome)) throw new ErroComando(`error: o remoto ${nome} já existe`, `para trocar a URL, use git remote set-url ${nome} <url>`);
      await git.addRemote({ fs, dir, remote: nome, url });
      return;
    }
    if (op === 'remove' || op === 'rm') {
      if (!nome) throw new ErroComando('use: git remote remove nome');
      await remotoDe(c, nome).catch(() => { throw new ErroComando(`error: remoto inexistente: '${nome}'`); });
      await git.deleteRemote({ fs, dir, remote: nome });
      return;
    }
    if (op === 'set-url') {
      if (!nome || !url) throw new ErroComando('use: git remote set-url origin <url>');
      if (!(await git.listRemotes({ fs, dir })).some((r) => r.remote === nome)) throw new ErroComando(`error: remoto inexistente: '${nome}'`);
      await git.setConfig({ fs, dir, path: `remote.${nome}.url`, value: url });
      return;
    }
    if (op === 'get-url') { out.out((await remotoDe(c, nome ?? 'origin')).url); return; }
    if (op === 'rename') {
      const novo = url;
      if (!nome || !novo) throw new ErroComando('use: git remote rename antigo novo');
      const r = await remotoDe(c, nome).catch(() => { throw new ErroComando(`error: remoto inexistente: '${nome}'`); });
      if ((await git.listRemotes({ fs, dir })).some((x) => x.remote === novo)) throw new ErroComando(`error: o remoto ${novo} já existe`);
      await git.addRemote({ fs, dir, remote: novo, url: r.url });
      // Leva junto os ramos remotos (antigo/x → novo/x) e os ramos locais que seguiam o antigo.
      for (const b of await git.listBranches({ fs, dir, remote: nome })) {
        if (b === 'HEAD') continue;
        await git.writeRef({ fs, gitdir: c.gitdir, ref: `refs/remotes/${novo}/${b}`, value: await resolver(c, `refs/remotes/${nome}/${b}`), force: true });
      }
      for (const b of await git.listBranches({ fs, dir })) {
        if ((await git.getConfig({ fs, dir, path: `branch.${b}.remote` })) === nome) await git.setConfig({ fs, dir, path: `branch.${b}.remote`, value: novo });
      }
      await git.deleteRemote({ fs, dir, remote: nome });
      return;
    }
    throw new ErroComando(`error: subcomando desconhecido: ${op}`, 'use git remote -v, git remote add, git remote set-url, git remote rename ou git remote remove');
  },

  async clone(s, args, out) {
    const o = opcoes(args);
    const [url, destino] = o.pos;
    if (!url) throw new ErroComando('use: git clone <url> [pasta]');
    const origem = gitdirDoRemoto(s, url, s.cwd);
    if (!origem) throw new ErroComando(`fatal: repositório '${url}' não encontrado`, 'confira a URL (neste terminal, o "GitHub" só tem os repositórios do exercício)');
    const nome = destino ?? url.replace(/\/$/, '').replace(/\.git$/, '').split(/[/:]/).pop()!;
    const dir = s.abs(nome);
    if (s.fs.existe(dir) && (!s.fs.ehPasta(dir) || s.fs.filhos(dir).length)) throw new ErroComando(`fatal: o caminho de destino '${nome}' já existe e não é uma pasta vazia`);
    out.out(`Clonando em '${nome}'...`);
    s.fs.criarPastas(dir);
    await git.init({ fs: s.fs, dir, defaultBranch: 'main' });
    await git.addRemote({ fs: s.fs, dir, remote: 'origin', url });
    const c: Ctx = { s, fs: s.fs, dir, gitdir: `${dir}/.git` };
    await buscar(c, new Saida(), 'origin');
    const ramos = await git.listBranches({ fs: s.fs, gitdir: origem });
    if (!ramos.length) {
      // Como o git: o main (ainda sem commits) já segue o origin/main.
      await definirUpstream(c, 'main', 'origin');
      out.out('aviso: parece que você clonou um repositório vazio.', 'dica');
      return;
    }
    const headRemoto = ((await s.fs.promises.readFile(`${origem}/HEAD`, 'utf8')) as string).replace(/^ref: refs\/heads\//, '').trim();
    const ramo = ramos.includes(headRemoto) ? headRemoto : ramos[0]!;
    await git.branch({ fs: s.fs, dir, ref: ramo, object: await resolver(c, `refs/remotes/origin/${ramo}`), force: true });
    await definirUpstream(c, ramo, 'origin');
    await git.checkout({ fs: s.fs, dir, ref: ramo, force: true });
    out.out('feito.');
  },

  async fetch(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    const nomes = o.tem('--all') ? (await git.listRemotes({ fs: c.fs, dir: c.dir })).map((r) => r.remote) : [o.pos[0] ?? 'origin'];
    for (const n of nomes) await buscar(c, out, n);
  },

  async pull(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    const ramo = await precisaDeRamo(c);
    const up = await upstream(c, ramo);
    const remoto = o.pos[0] ?? up?.remoto ?? 'origin';
    const deLa = o.pos[1] ?? (up && up.remoto === remoto ? up.ramo : undefined);
    if (!deLa) throw new ErroComando(`Não há informação de rastreamento para o ramo atual.`, `diga de onde puxar (git pull ${remoto} ${ramo}) ou configure com git branch --set-upstream-to=${remoto}/${ramo}`);
    const r = await buscar(c, out, remoto);
    const ref = `refs/remotes/${remoto}/${deLa}`;
    if (!(await git.resolveRef({ fs: c.fs, gitdir: c.gitdir, ref }).catch(() => null))) throw new ErroComando(`fatal: não encontrei a referência remota ${deLa}`);
    let head: string | null = null;
    try { head = await resolver(c, 'HEAD'); } catch { /* ramo sem commits: só aponta */ }
    if (!head) {
      await git.writeRef({ fs: c.fs, gitdir: c.gitdir, ref: `refs/heads/${ramo}`, value: await resolver(c, ref), force: true });
      await git.checkout({ fs: c.fs, dir: c.dir, ref: ramo, force: true });
      return;
    }
    // O git marca os conflitos de um pull com o hash do commit remoto.
    await mesclar(c, out, await resolver(c, ref), deLa, { ff: true, ffOnly: o.tem('--ff-only'), mensagem: `Merge branch '${deLa}' of ${r.url}` });
  },

  async push(s, args, out) {
    const c = contexto(s);
    const o = opcoes(args);
    const atual = await git.currentBranch({ fs: c.fs, dir: c.dir });
    const up = atual ? await upstream(c, atual) : null;
    let [remoto, ramo] = o.pos;
    if (!remoto && !up) {
      if (!atual) throw new ErroComando('fatal: você não está em nenhum ramo');
      throw new ErroComando(`fatal: o ramo atual ${atual} não tem ramo upstream (não sabe para onde enviar).`,
        `para enviar e definir o remoto como upstream, use\n      git push --set-upstream origin ${atual}\n    (ou o atalho: git push -u origin ${atual})`);
    }
    remoto ??= up!.remoto;
    if (o.tem('--delete', '-d')) {
      if (!ramo) throw new ErroComando('use: git push origin --delete nome-do-ramo');
      const r = await remotoDe(c, remoto);
      await git.deleteRef({ fs: c.fs, gitdir: r.gitdir, ref: `refs/heads/${ramo}` }).catch(() => { throw new ErroComando(`error: o ramo '${ramo}' não existe no remoto`); });
      await git.deleteRef({ fs: c.fs, gitdir: c.gitdir, ref: `refs/remotes/${remoto}/${ramo}` }).catch(() => {});
      out.out(`Para ${r.url}\n - [apagado]         ${ramo}`);
      return;
    }
    ramo ??= up?.remoto === remoto ? up.ramo : atual ?? undefined;
    if (!ramo) throw new ErroComando('fatal: diga o ramo (git push origin main)');
    const [local, la] = ramo.includes(':') ? ramo.split(':') as [string, string] : [ramo, ramo];
    const r = await remotoDe(c, remoto);
    let oid: string;
    try { oid = await resolver(c, `refs/heads/${local}`); } catch { throw new ErroComando(`error: src refspec ${local} não corresponde a nada`, `o ramo '${local}' não existe aqui (ou ainda não tem commits)`); }
    const antes = await git.resolveRef({ fs: c.fs, gitdir: r.gitdir, ref: `refs/heads/${la}` }).catch(() => null);
    out.out(`Para ${r.url}`);
    if (antes === oid) {
      out.out('Tudo atualizado');
    } else {
      if (antes && !o.tem('-f', '--force', '--force-with-lease')) {
        const temAqui = c.fs.existe(`${c.gitdir}/objects/${antes.slice(0, 2)}/${antes.slice(2)}`);
        const avanca = temAqui && await git.isDescendent({ fs: c.fs, gitdir: c.gitdir, oid, ancestor: antes, depth: -1 });
        if (!avanca) {
          out.out(` ! [rejeitado]        ${local} -> ${la} (${temAqui ? 'non-fast-forward' : 'fetch first'})`, 'vermelho');
          throw new ErroComando(`error: falha ao enviar algumas referências para '${r.url}'`,
            'o remoto tem commits que você ainda não tem. Traga-os com "git pull", resolva se houver conflito, e envie de novo');
        }
      }
      await copiarObjetos(c.fs, c.gitdir, r.gitdir);
      await git.writeRef({ fs: c.fs, gitdir: r.gitdir, ref: `refs/heads/${la}`, value: oid, force: true });
      out.out(antes ? `   ${curto(antes)}${o.tem('-f', '--force') ? '...' : '..'}${curto(oid)}  ${local} -> ${la}${o.tem('-f', '--force') ? ' (forçado)' : ''}` : ` * [novo ramo]      ${local} -> ${la}`);
    }
    await git.writeRef({ fs: c.fs, gitdir: c.gitdir, ref: `refs/remotes/${remoto}/${la}`, value: oid, force: true });
    if (o.tem('-u', '--set-upstream')) {
      await definirUpstream(c, local, remoto, la);
      out.out(`branch '${local}' configurado para rastrear '${remoto}/${la}'.`);
    }
  },

  async help(_s, _args, out) {
    out.out(AJUDA_GIT);
  },
};

/** Caminho relativo à raiz do repositório ("" = o repositório todo). */
function relativo(c: Ctx, alvo: string): string {
  const abs = c.s.abs(alvo);
  if (abs === c.dir) return '';
  if (!abs.startsWith(`${c.dir}/`)) throw new ErroComando(`fatal: ${alvo}: está fora do repositório em '${c.s.curto(c.dir)}'`);
  return abs.slice(c.dir.length + 1);
}

/** Arquivos (do stage ou do HEAD) dentro dos alvos. */
async function caminhosDoAlvo(c: Ctx, alvos: string[], _de: 'stage'): Promise<string[]> {
  const todos = new Set((await git.statusMatrix({ fs: c.fs, dir: c.dir })).filter(([, h, , st]) => h || st).map(([p]) => p));
  const r: string[] = [];
  for (const a of alvos) {
    const p = relativo(c, a);
    const achados = [...todos].filter((f) => p === '' || f === p || f.startsWith(`${p}/`));
    if (!achados.length) throw new ErroComando(`error: o caminho '${a}' não corresponde a nenhum arquivo conhecido pelo git`);
    r.push(...achados);
  }
  return r;
}

/** git restore / git checkout -- arquivo: volta o arquivo ao que está no stage (ou numa revisão). */
async function restaurar(c: Ctx, alvos: string[], fonte?: string) {
  const caminhos = await caminhosDoAlvo(c, alvos, 'stage');
  try {
    if (fonte) {
      const oid = await resolver(c, fonte);
      const arvore = await conteudos(c, { commit: oid });
      for (const p of caminhos) {
        const t = arvore.get(p);
        if (t === undefined) { if (c.fs.existe(`${c.dir}/${p}`)) await c.fs.promises.unlink(`${c.dir}/${p}`); }
        else { c.fs.criarPastas(`${c.dir}/${p}`.replace(/\/[^/]+$/, '')); await c.fs.promises.writeFile(`${c.dir}/${p}`, t); }
      }
      return;
    }
    const stage = await conteudos(c, 'stage');
    for (const p of caminhos) {
      const t = stage.get(p);
      if (t === undefined) continue;
      c.fs.criarPastas(`${c.dir}/${p}`.replace(/\/[^/]+$/, ''));
      await c.fs.promises.writeFile(`${c.dir}/${p}`, t);
    }
  } catch (e) { throw traduzir(e); }
}

/** Antes de um reset --hard: arquivos que só existem no stage (adicionados e nunca commitados) somem do stage e da pasta. */
async function apagarStageIntruso(c: Ctx, alvo: string) {
  const arvore = await conteudos(c, { commit: alvo });
  for (const [p, head, , stage] of await git.statusMatrix({ fs: c.fs, dir: c.dir })) {
    if (!head && stage && !arvore.has(p)) {
      await git.remove({ fs: c.fs, dir: c.dir, filepath: p });
      if (c.fs.existe(`${c.dir}/${p}`)) await c.fs.promises.unlink(`${c.dir}/${p}`);
    }
  }
}

async function trocar(s: Sessao, alvo: string, out: Saida, o: { criar?: boolean; inicio?: string | undefined; soRamo?: boolean; destacar?: boolean }) {
  const c = contexto(s);
  const fs = c.fs, dir = c.dir;
  if (await lerGit(c, ARQ.mergeHead)) throw new ErroComando('error: você está no meio de um merge com conflitos', 'termine o merge (git add + git commit) ou desista com git merge --abort');
  const ramos = await git.listBranches({ fs, dir });
  if (o.criar) {
    if (ramos.includes(alvo)) throw new ErroComando(`fatal: já existe um ramo chamado '${alvo}'`, `para ir até ele, use git switch ${alvo}`);
    let oid: string | null = null;
    try { oid = await resolver(c, o.inicio ?? 'HEAD'); } catch (e) { if (o.inicio) throw e; }
    if (!oid) {
      // Repositório sem commits: só muda o nome do ramo do HEAD.
      await fs.promises.writeFile(`${c.gitdir}/HEAD`, `ref: refs/heads/${alvo}\n`);
      out.out(`Mudou para um novo ramo '${alvo}'`);
      return;
    }
    try {
      await git.branch({ fs, dir, ref: alvo, object: oid });
      await git.checkout({ fs, dir, ref: alvo });
    } catch (e) { throw traduzir(e); }
    out.out(`Mudou para um novo ramo '${alvo}'`);
    return;
  }
  if (ramos.includes(alvo) && !o.destacar) {
    if ((await git.currentBranch({ fs, dir })) === alvo) { out.out(`Já está em '${alvo}'`); return; }
    try { await git.checkout({ fs, dir, ref: alvo }); } catch (e) { throw traduzir(e); }
    out.out(`Mudou para o ramo '${alvo}'`);
    const up = await upstream(c, alvo);
    if (up) out.out(`Seu ramo rastreia '${up.remoto}/${up.ramo}'.`);
    return;
  }
  // Ramo que só existe no remoto: cria o local rastreando o remoto (como o git faz).
  for (const r of await git.listRemotes({ fs, dir })) {
    if (!o.destacar && (await git.listBranches({ fs, dir, remote: r.remote })).includes(alvo)) {
      const oid = await resolver(c, `refs/remotes/${r.remote}/${alvo}`);
      try {
        await git.branch({ fs, dir, ref: alvo, object: oid });
        await git.checkout({ fs, dir, ref: alvo });
      } catch (e) { throw traduzir(e); }
      await definirUpstream(c, alvo, r.remote);
      out.out(`branch '${alvo}' configurado para rastrear '${r.remote}/${alvo}'.`);
      out.out(`Mudou para um novo ramo '${alvo}'`);
      return;
    }
  }
  if (o.soRamo) throw new ErroComando(`fatal: ramo inválido: ${alvo}`, `para criar um ramo novo, use git switch -c ${alvo}`);
  const oid = await resolver(c, alvo);
  try { await git.checkout({ fs, dir, ref: oid }); } catch (e) { throw traduzir(e); }
  const { commit } = await git.readCommit({ fs, gitdir: c.gitdir, oid });
  out.out(`Nota: mudando para '${alvo}'.\n\nVocê está com o HEAD destacado: pode olhar e experimentar, mas commits feitos aqui\nnão ficam em nenhum ramo. Para voltar: git switch main (ou crie um ramo: git switch -c nome).\n\nHEAD agora está em ${curto(oid)} ${commit.message.split('\n')[0]}`);
}

const NAO_TEM = ['rebase', 'cherry-pick', 'bisect', 'blame', 'reflog', 'worktree', 'submodule', 'am', 'apply', 'mv', 'grep', 'gc', 'clean', 'describe', 'shortlog', 'notes'];

const AJUDA_GIT = `Comandos do git neste terminal:
  começar     init, clone, config
  mudanças    status, add, rm, commit, diff, show, log, restore
  ramos       branch, switch, checkout, merge, tag
  desfazer    restore, reset, revert, stash
  remotos     remote, fetch, pull, push
Opções úteis: log --oneline --all, commit -m "msg", commit -am "msg", switch -c nome, merge --no-ff,
reset --soft|--mixed|--hard, push -u origin main, status -s, diff --staged.`;

/** `git <subcomando> ...` */
export async function executarGit(s: Sessao, args: string[], out: Saida): Promise<void> {
  const [sub, ...resto] = args;
  if (!sub || sub === '--help' || sub === '-h') { out.out(AJUDA_GIT); return; }
  if (sub === '--version' || sub === 'version') { out.out(`git version 2.47.0 (simulado com isomorphic-git ${git.version()})`); return; }
  const cmd = COMANDOS[sub];
  if (!cmd) {
    if (NAO_TEM.includes(sub)) throw new ErroComando(`git ${sub}: este terminal simulado ainda não tem esse comando`);
    throw new ErroComando(`git: '${sub}' não é um comando do git. Veja 'git help'.`);
  }
  // -q / --quiet (também junto: -qm, -qam) cala a saída normal; os erros continuam aparecendo.
  const semQ = resto.map((a) => (a === '--quiet' ? '-q' : /^-[a-zA-Z]*q[a-zA-Z]*$/.test(a) && a !== '-q' ? a.replace('q', '') : a));
  out.silencio = semQ.some((a, i) => a !== resto[i] || a === '-q');
  try {
    await cmd(s, semQ.filter((a) => a !== '-q'), out);
  } catch (e) {
    throw traduzir(e);
  } finally {
    out.silencio = false;
  }
}

export { git };
