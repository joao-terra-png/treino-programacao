// Sistema de arquivos em memória com a API `fs.promises` que o isomorphic-git usa (e o shell simulado).
// No lugar do lightning-fs da especificação: cada terminal começa do zero e não precisa persistir, e assim o
// mesmo código roda no Node (validador e testes) sem IndexedDB.
import { Buffer } from 'buffer';

interface No { dir: boolean; dados: Uint8Array; mtime: number; ino: number }

function erro(code: string, caminho: string): Error {
  return Object.assign(new Error(`${code}: ${caminho}`), { code });
}

/** "/a/./b/../c/" → "/a/c" (sempre absoluto). */
export function normalizar(caminho: string): string {
  const partes: string[] = [];
  for (const p of caminho.split('/')) {
    if (!p || p === '.') continue;
    if (p === '..') partes.pop(); else partes.push(p);
  }
  return `/${partes.join('/')}`;
}

export const pai = (c: string) => normalizar(`${c}/..`);
export const nomeDe = (c: string) => c.slice(c.lastIndexOf('/') + 1);

const texto = new TextEncoder();

export class FsMemoria {
  private nos = new Map<string, No>();
  private ino = 1;
  // Cada escrita ganha um segundo novo: o isomorphic-git compara mtime/tamanho para saber se o arquivo mudou.
  private relogio = 1_767_225_600_000;

  constructor() {
    this.nos.set('/', this.novo(true));
  }

  private novo(dir: boolean, dados = new Uint8Array()): No {
    this.relogio += 1000;
    return { dir, dados, mtime: this.relogio, ino: this.ino++ };
  }

  private pegar(c: string): No {
    const n = this.nos.get(normalizar(c));
    if (!n) throw erro('ENOENT', c);
    return n;
  }

  private pastaPai(c: string): void {
    const p = this.nos.get(pai(c));
    if (!p) throw erro('ENOENT', c);
    if (!p.dir) throw erro('ENOTDIR', c);
  }

  /** mkdir -p síncrono. */
  criarPastas(c: string): void {
    const k = normalizar(c);
    if (this.nos.has(k)) return;
    this.criarPastas(pai(k));
    this.nos.set(k, this.novo(true));
  }

  existe(c: string): boolean { return this.nos.has(normalizar(c)); }
  ehPasta(c: string): boolean { return !!this.nos.get(normalizar(c))?.dir; }

  /** Filhos diretos (nomes), em ordem alfabética. */
  filhos(c: string): string[] {
    const base = normalizar(c);
    const pre = base === '/' ? '/' : `${base}/`;
    const nomes: string[] = [];
    for (const k of this.nos.keys()) if (k !== base && k.startsWith(pre) && !k.slice(pre.length).includes('/')) nomes.push(k.slice(pre.length));
    return nomes.sort();
  }

  /** Apaga um caminho e tudo dentro dele. */
  apagarTudo(c: string): void {
    const base = normalizar(c);
    for (const k of [...this.nos.keys()]) if (k === base || k.startsWith(`${base}/`)) this.nos.delete(k);
  }

  /** Move um arquivo ou pasta (com o conteúdo). */
  mover(de: string, para: string): void {
    const a = normalizar(de), b = normalizar(para);
    this.pegar(a);
    this.pastaPai(b);
    for (const [k, n] of [...this.nos]) {
      if (k === a || k.startsWith(`${a}/`)) { this.nos.delete(k); this.nos.set(b + k.slice(a.length), n); }
    }
  }

  // ---- API do fs.promises (o que o isomorphic-git chama) ----
  promises = {
    readFile: async (c: string, opcoes?: string | { encoding?: string }) => {
      const n = this.pegar(c);
      if (n.dir) throw erro('EISDIR', c);
      const enc = typeof opcoes === 'string' ? opcoes : opcoes?.encoding;
      return enc ? new TextDecoder().decode(n.dados) : Buffer.from(n.dados);
    },
    writeFile: async (c: string, dados: string | Uint8Array) => {
      const k = normalizar(c);
      this.pastaPai(k);
      if (this.nos.get(k)?.dir) throw erro('EISDIR', c);
      const bytes = typeof dados === 'string' ? texto.encode(dados) : new Uint8Array(dados);
      this.nos.set(k, this.novo(false, bytes));
    },
    unlink: async (c: string) => {
      const n = this.pegar(c);
      if (n.dir) throw erro('EISDIR', c);
      this.nos.delete(normalizar(c));
    },
    mkdir: async (c: string, opcoes?: { recursive?: boolean }) => {
      const k = normalizar(c);
      if (this.nos.has(k)) {
        if (opcoes?.recursive && this.nos.get(k)!.dir) return;
        throw erro('EEXIST', c);
      }
      if (opcoes?.recursive && !this.nos.has(pai(k))) await this.promises.mkdir(pai(k), opcoes);
      this.pastaPai(k);
      this.nos.set(k, this.novo(true));
    },
    rmdir: async (c: string) => {
      const n = this.pegar(c);
      if (!n.dir) throw erro('ENOTDIR', c);
      if (this.filhos(c).length) throw erro('ENOTEMPTY', c);
      this.nos.delete(normalizar(c));
    },
    readdir: async (c: string) => {
      if (!this.pegar(c).dir) throw erro('ENOTDIR', c);
      return this.filhos(c);
    },
    stat: async (c: string) => {
      const n = this.pegar(c);
      return {
        type: n.dir ? 'dir' : 'file', mode: n.dir ? 0o40755 : 0o100644, size: n.dados.length, ino: n.ino,
        mtimeMs: n.mtime, ctimeMs: n.mtime, uid: 1, gid: 1, dev: 1,
        isFile: () => !n.dir, isDirectory: () => n.dir, isSymbolicLink: () => false,
      };
    },
    lstat: async (c: string) => this.promises.stat(c),
    readlink: async (c: string): Promise<string> => { throw erro('EINVAL', c); },
    symlink: async (_alvo: string, c: string) => { throw erro('ENOSYS', c); },
    chmod: async () => {},
  };
}
