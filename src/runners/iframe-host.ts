// "Runner" de HTML: roda a página num iframe isolado e escondido (não há worker: o DOM só existe na
// página). Para a interface comum, a saída é o que o código escreveu no console.
import type { Host } from './host';
import type { Lang, LoadInfo, LoadProgress, Modulos, RunResult } from './types';
import { montarDocumento, resultadoDoIframe, rodarNoIframe } from './web-nucleo';
import { explicarErroJs } from './js-nucleo';

let canais = 0;
export const novoCanal = () => `lc-${Date.now().toString(36)}-${++canais}`;

export class IframeHost implements Host {
  readonly loaded = true;
  load(): Promise<LoadInfo> { return Promise.resolve({ loadMs: 0, decodedBytes: 0 }); }
  onProgress(_fn: (p: LoadProgress) => void): () => void { return () => {}; }
  async run(_lang: Lang, code: string, stdin: string, timeoutMs: number, modulos?: Modulos): Promise<RunResult> {
    const canal = novoCanal();
    const doc = montarDocumento(code, { canal, entrada: stdin, ...(modulos ? { modulos } : {}) });
    return resultadoDoIframe(await rodarNoIframe({ doc, canal, tempoMs: timeoutMs }), explicarErroJs);
  }
}
