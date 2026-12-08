/// <reference lib="webworker" />
// Runner de pseudocódigo: o interpretador de src/pseudo roda num worker só para que um laço
// infinito possa ser interrompido (o host encerra o worker no tempo limite). Nada para baixar.
import { OutputBuffer, post, serve } from './worker-utils';
import { executarPseudo } from '../pseudo/index.ts';

serve({
  async init() { /* nada para carregar */ },
  async run({ id, code, stdin }) {
    const out = new OutputBuffer(id, 'stdout');
    post({ type: 'running', id });
    const r = executarPseudo(code, stdin, { aoEscrever: (t) => out.write(t) });
    // A saída já foi para o OutputBuffer (cortada no limite); o resultado leva o mesmo texto.
    post({ type: 'result', id, result: { ...r, stdout: out.text, truncated: out.truncated } });
  },
});
