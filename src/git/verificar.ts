// Correção dos exercícios de Git (correcao "git"): cada verificação é o corpo de uma função assíncrona que olha o
// estado do repositório com os ajudantes abaixo e chama afirmar(condição, "mensagem para o aluno").
// O resultado tem a forma da correção pela saída (a "entrada" de cada caso é a descrição), como na correção "dom".
import * as git from 'isomorphic-git';
import type { ResultadoCaso, ResultadoCorrecao } from '../conteudo/correcao.ts';
import type { Verificacao } from '../conteudo/schema.ts';
import { estadoArquivos, gitdirDoRemoto, listarCommits, resolver } from './git.ts';
import type { Sessao } from './sessao.ts';

class Reprovado extends Error {}

export interface CommitInfo { oid: string; titulo: string; mensagem: string; pais: string[]; autor: string }

/** Os ajudantes que as verificações usam (documentados no README, "Exercícios de Git"). */
export function ajudantes(s: Sessao, pasta: string, comandos: string[]) {
  const dir = s.abs(pasta);
  const c = { s, fs: s.fs, dir, gitdir: `${dir}/.git` };
  const existeRepo = () => s.fs.ehPasta(c.gitdir);
  const oid = async (rev: string) => (existeRepo() ? resolver(c, rev).catch(() => null) : null);
  const info = (x: { oid: string; commit: git.CommitObject }): CommitInfo => ({
    oid: x.oid, titulo: x.commit.message.split('\n')[0] ?? '', mensagem: x.commit.message.replace(/\n+$/, ''), pais: x.commit.parent, autor: x.commit.author.name,
  });
  const commits = async (rev = 'HEAD') => {
    const o = await oid(rev);
    return o ? (await listarCommits(c, [o])).map(info) : [];
  };
  const lerArquivo = async (p: string) => {
    const k = `${dir}/${p}`;
    return s.fs.existe(k) && !s.fs.ehPasta(k) ? ((await s.fs.promises.readFile(k, 'utf8')) as string) : null;
  };
  return {
    afirmar(condicao: unknown, mensagem: string) { if (!condicao) throw new Reprovado(mensagem); },
    existeRepo,
    comandos,
    oid,
    commits,
    async ramoAtual() { return existeRepo() ? ((await git.currentBranch({ fs: s.fs, dir })) ?? null) : null; },
    async ramos() { return existeRepo() ? git.listBranches({ fs: s.fs, dir }) : []; },
    async tags() { return existeRepo() ? git.listTags({ fs: s.fs, dir }) : []; },
    /** Commits alcançáveis por `rev` que `base` não tem (ex.: os commits feitos na feature). */
    async exclusivos(rev: string, base: string) {
      const daBase = new Set((await commits(base)).map((x) => x.oid));
      return (await commits(rev)).filter((x) => !daBase.has(x.oid));
    },
    /** `a` é ancestral de `b` (ou o mesmo commit)? */
    async ancestral(a: string, b: string) {
      const x = await oid(a), y = await oid(b);
      return !!x && !!y && (x === y || (await commits(y)).some((k) => k.oid === x));
    },
    arquivo: lerArquivo,
    /** Um arquivo ou pasta existe (caminho relativo ao repositório; "../x" sai dele). */
    existe(caminho: string) { return s.fs.existe(s.abs(`${dir}/${caminho}`)); },
    /** Arquivos guardados num commit (ex.: para ver o que entrou e o que ficou de fora). */
    async arquivosNoCommit(rev = 'HEAD') {
      const o = await oid(rev);
      return o ? git.listFiles({ fs: s.fs, gitdir: c.gitdir, ref: o }) : [];
    },
    async noCommit(rev: string, caminho: string) {
      const o = await oid(rev);
      if (!o) return null;
      try {
        const { blob } = await git.readBlob({ fs: s.fs, gitdir: c.gitdir, oid: o, filepath: caminho });
        return new TextDecoder().decode(blob);
      } catch { return null; }
    },
    async estado() {
      const e = await estadoArquivos(c);
      return { ...e, limpo: !e.preparados.length && !e.naoPreparados.length && !e.conflitos.length && !e.naoRastreados.length };
    },
    async rastreado(caminho: string) { return existeRepo() && (await git.listFiles({ fs: s.fs, dir })).includes(caminho); },
    async ignorado(caminho: string) { return existeRepo() && git.isIgnored({ fs: s.fs, dir, filepath: caminho }); },
    async emMerge() { return s.fs.existe(`${c.gitdir}/MERGE_HEAD`); },
    async stashes() { return existeRepo() ? ((await git.stash({ fs: s.fs, dir, op: 'list' })) as unknown as string[]) ?? [] : []; },
    async config(chave: string) {
      const v = existeRepo() ? await git.getConfig({ fs: s.fs, dir, path: chave }) : undefined;
      return (v as string | undefined) ?? s.configGlobal.get(chave) ?? null;
    },
    async remotos() { return existeRepo() ? (await git.listRemotes({ fs: s.fs, dir })).map((r) => ({ nome: r.remote, url: r.url })) : []; },
    /** Oid do ramo no repositório remoto de verdade (não a cópia origin/x local). */
    async remoto(ramo: string, nome = 'origin') {
      if (!existeRepo()) return null;
      const url = (await git.getConfig({ fs: s.fs, dir, path: `remote.${nome}.url` })) as string | undefined;
      const gd = url ? gitdirDoRemoto(s, url, dir) : null;
      return gd ? git.resolveRef({ fs: s.fs, gitdir: gd, ref: `refs/heads/${ramo}` }).catch(() => null) : null;
    },
  };
}

export type Ajudantes = ReturnType<typeof ajudantes>;

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (...v: unknown[]) => Promise<void>;

/** Roda as verificações no estado atual da sessão. */
export async function corrigirGit(verificacoes: Verificacao[], s: Sessao, opcoes: { pasta: string; comandos: string[] }): Promise<ResultadoCorrecao> {
  const h = ajudantes(s, opcoes.pasta, opcoes.comandos);
  const casos: ResultadoCaso[] = [];
  for (let i = 0; i < verificacoes.length; i++) {
    const v = verificacoes[i]!;
    const t0 = performance.now();
    let veredito: ResultadoCaso['veredito'] = 'aceito', obtido = '';
    try {
      await new AsyncFunction(...Object.keys(h), v.codigo)(...Object.values(h));
    } catch (e) {
      if (e instanceof Reprovado) { veredito = 'resposta_errada'; obtido = e.message; }
      else { veredito = 'runtime_error'; obtido = `A verificação não conseguiu olhar o repositório: ${e instanceof Error ? e.message : String(e)}`; }
    }
    casos.push({ indice: i, oculto: v.oculto, veredito, entrada: v.descricao, esperado: '', obtido, stderr: '', timeMs: Math.round(performance.now() - t0) });
  }
  const falha = casos.find((x) => x.veredito !== 'aceito');
  return { veredito: falha ? falha.veredito : 'aceito', casos, naoExecutados: 0, timeMs: Math.max(0, ...casos.map((x) => x.timeMs)), diagnostics: [] };
}
