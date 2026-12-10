import type { FromWorker, Lang, LoadInfo, LoadProgress, Modulos, RunResult, ToWorker } from './types';

/** O que a página usa de um runner (WorkerHost, ou o iframe do HTML). */
export interface Host {
  readonly loaded: boolean;
  load(): Promise<LoadInfo>;
  onProgress(fn: (p: LoadProgress) => void): () => void;
  run(lang: Lang, code: string, stdin: string, timeoutMs: number, modulos?: Modulos): Promise<RunResult>;
}

/**
 * Dono de um Web Worker de runner. Carrega o runtime sob demanda, conta o timeout só durante a
 * execução e, se o tempo estourar, encerra o worker (único jeito de parar um laço infinito) —
 * o próximo run cria outro e recarrega o runtime (do cache HTTP/service worker).
 */
export class WorkerHost implements Host {
  private worker: Worker | null = null;
  private ready: Promise<LoadInfo> | null = null;
  private nextId = 1;
  private progressListeners = new Set<(p: LoadProgress) => void>();
  /** Execuções entram numa fila: vários blocos da teoria podem pedir ao mesmo tempo. */
  private fila: Promise<unknown> = Promise.resolve();

  constructor(private readonly create: () => Worker) {}

  onProgress(fn: (p: LoadProgress) => void): () => void {
    this.progressListeners.add(fn);
    return () => this.progressListeners.delete(fn);
  }

  get loaded(): boolean {
    return this.worker !== null && this.ready !== null;
  }

  /** Carrega o runtime (se ainda não carregou). */
  load(): Promise<LoadInfo> {
    if (this.ready) return this.ready;
    const w = this.create();
    this.worker = w;
    this.ready = new Promise<LoadInfo>((resolve, reject) => {
      const onMsg = (ev: MessageEvent<FromWorker>) => {
        const m = ev.data;
        if (m.type === 'progress') this.progressListeners.forEach((fn) => fn(m.progress));
        else if (m.type === 'ready') { w.removeEventListener('message', onMsg); resolve(m.info); }
        else if (m.type === 'init_error') { w.removeEventListener('message', onMsg); this.reset(); reject(new Error(m.message)); }
      };
      w.addEventListener('message', onMsg);
      w.addEventListener('error', (e) => { this.reset(); reject(new Error(e.message || 'Falha ao iniciar o worker')); }, { once: true });
      w.postMessage({ type: 'init' } satisfies ToWorker);
    });
    return this.ready;
  }

  run(lang: Lang, code: string, stdin: string, timeoutMs: number, modulos?: Modulos): Promise<RunResult> {
    const r = this.fila.then(async () => {
      await this.load();
      return this.exec(lang, code, stdin, timeoutMs, modulos);
    });
    this.fila = r.catch(() => {});
    return r;
  }

  private exec(lang: Lang, code: string, stdin: string, timeoutMs: number, modulos?: Modulos): Promise<RunResult> {
    const w = this.worker!;
    const id = this.nextId++;
    let stdout = '';
    let stderr = '';
    let compileMs: number | undefined;
    return new Promise<RunResult>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (r: RunResult) => {
        clearTimeout(timer);
        w.removeEventListener('message', onMsg);
        resolve(r);
      };
      const onMsg = (ev: MessageEvent<FromWorker>) => {
        const m = ev.data;
        if (!('id' in m) || m.id !== id) return;
        if (m.type === 'running') {
          compileMs = m.compileMs;
          timer = setTimeout(() => {
            this.reset();
            finish({
              status: 'timeout', stdout, timeMs: timeoutMs, compileMs,
              stderr: stderr + `Tempo limite excedido (${(timeoutMs / 1000).toFixed(1)} s). Há um laço infinito ou o algoritmo é lento demais?`,
            });
          }, timeoutMs);
        } else if (m.type === 'output') {
          if (m.stream === 'stdout') stdout += m.text; else stderr += m.text;
        } else if (m.type === 'result') {
          if (m.reiniciar) this.reset();
          finish(m.result);
        }
      };
      w.addEventListener('message', onMsg);
      w.postMessage({ type: 'run', id, lang, code, stdin, ...(modulos ? { modulos } : {}) } satisfies ToWorker);
    });
  }

  /** Encerra o worker; o próximo uso cria outro. */
  reset(): void {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }
}
