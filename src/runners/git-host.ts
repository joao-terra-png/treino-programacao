// "Runner" de Git: roda um script de terminal (um comando por linha) num repositório novo, na própria página.
// Não precisa de worker: os comandos são poucos e curtos, e o isomorphic-git não tem laço que trave.
import type { Host } from './host';
import type { Lang, LoadInfo, LoadProgress, RunResult } from './types';

export class GitHost implements Host {
  loaded = false;
  async load(): Promise<LoadInfo> {
    const t0 = performance.now();
    await import('../git/rodar');
    this.loaded = true;
    return { loadMs: Math.round(performance.now() - t0), decodedBytes: 0 };
  }
  onProgress(_fn: (p: LoadProgress) => void): () => void { return () => {}; }
  async run(_lang: Lang, code: string): Promise<RunResult> {
    const { rodarScript } = await import('../git/rodar');
    this.loaded = true;
    const { sessao: _s, ...r } = await rodarScript(code);
    return r;
  }
}
