/// <reference lib="webworker" />
// Runner de JavaScript de console: o código roda como módulo dentro deste worker, então um laço
// infinito é parado pelo host (encerra o worker no tempo limite). Nada para baixar.
import { post, serve } from './worker-utils';
import { executarJs, explicarErroJs } from './js-nucleo.ts';
import { apiSimulada } from './web-nucleo.ts';
import { BIBLIOTECAS } from './express-simulado.ts';

const api = String(apiSimulada);

serve({
  async init() { /* nada para carregar */ },
  async run({ id, code, stdin, modulos }) {
    post({ type: 'running', id });
    const r = await executarJs({ codigo: code, entrada: stdin, modulos: modulos ?? {}, api, bibliotecas: BIBLIOTECAS });
    const explicacao = r.status !== 'ok' ? explicarErroJs(r.stderr) : null;
    if (explicacao) r.stderr += `\n→ ${explicacao}`;
    post({ type: 'result', id, result: r });
  },
});
