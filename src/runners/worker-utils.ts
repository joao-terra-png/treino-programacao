/// <reference lib="webworker" />
import { OUTPUT_LIMIT, type FromWorker, type LoadInfo, type ToWorker } from './types';

export function post(msg: FromWorker): void {
  (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg);
}

/** Soma o tamanho (descomprimido) dos arquivos baixados por este worker (Resource Timing). */
export function downloadSizes(): Pick<LoadInfo, 'decodedBytes'> {
  let decodedBytes = 0;
  for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) decodedBytes += e.decodedBodySize;
  return { decodedBytes };
}

/**
 * Junta a saída do programa, corta no limite e manda pedaços para a página de tempos em tempos,
 * para que o aluno veja o que foi impresso mesmo se o worker for encerrado por timeout.
 */
export class OutputBuffer {
  text = '';
  truncated = false;
  private sent = 0;
  private lastFlush = 0;

  constructor(private readonly id: number, private readonly stream: 'stdout' | 'stderr') {}

  write(s: string): void {
    if (this.truncated) return;
    if (this.text.length + s.length > OUTPUT_LIMIT) {
      this.text += s.slice(0, OUTPUT_LIMIT - this.text.length);
      this.truncated = true;
    } else {
      this.text += s;
    }
    const now = performance.now();
    if (now - this.lastFlush > 200) this.flush(now);
  }

  flush(now = performance.now()): void {
    this.lastFlush = now;
    if (this.sent < this.text.length) {
      post({ type: 'output', id: this.id, stream: this.stream, text: this.text.slice(this.sent) });
      this.sent = this.text.length;
    }
  }
}

/** Liga o protocolo de mensagens: init carrega o runtime uma vez; run executa um programa. */
export function serve(handlers: {
  init: () => Promise<void>;
  run: (msg: Extract<ToWorker, { type: 'run' }>) => Promise<void>;
}): void {
  let ready: Promise<void> | null = null;
  // addEventListener (e não self.onmessage): o dotnet.js sobrescreve self.onmessage quando roda num worker.
  self.addEventListener('message', async (ev: MessageEvent<ToWorker>) => {
    const m = ev.data;
    if (m.type === 'init') {
      const t0 = performance.now();
      ready ??= handlers.init();
      try {
        await ready;
        post({ type: 'ready', info: { loadMs: Math.round(performance.now() - t0), ...downloadSizes() } });
      } catch (e) {
        post({ type: 'init_error', message: e instanceof Error ? e.message : String(e) });
      }
    } else if (m.type === 'run') {
      await ready;
      try {
        await handlers.run(m);
      } catch (e) {
        post({
          type: 'result', id: m.id,
          result: { status: 'runtime_error', stdout: '', stderr: `Erro interno do runner: ${e instanceof Error ? e.message : String(e)}`, timeMs: 0 },
        });
      }
    }
  });
}
