// Scripts de terminal: uma linha por comando, como um `bash -e script.sh` (para no primeiro erro).
// Usado pelo runner "git" (blocos executar/preveja da teoria), pela preparação dos exercícios e pelo validador.
import type { RunResult } from '../runners/types.ts';
import { Sessao } from './sessao.ts';

export const linhasDoScript = (codigo: string) => codigo.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

/** Roda o script numa sessão (nova, se não for passada). stdout = saída dos comandos; stderr = o erro que parou. */
export async function rodarScript(codigo: string, s = new Sessao()): Promise<RunResult & { sessao: Sessao }> {
  const t0 = performance.now();
  const out: string[] = [];
  const err: string[] = [];
  for (const linha of linhasDoScript(codigo)) {
    const r = await s.executar(linha);
    for (const l of r.linhas) (l.tipo === 'erro' || l.tipo === 'dica' ? err : out).push(l.texto);
    if (!r.ok) {
      err.unshift(`$ ${linha}`);
      return { status: 'runtime_error', stdout: out.join('\n'), stderr: err.join('\n'), timeMs: Math.round(performance.now() - t0), sessao: s };
    }
  }
  return { status: 'ok', stdout: out.length ? `${out.join('\n')}\n` : '', stderr: err.join('\n'), timeMs: Math.round(performance.now() - t0), sessao: s };
}

/** Sessão depois da preparação de um exercício ou bloco; lança se algum comando falhar (erro do conteúdo). */
export async function prepararSessao(preparacao = ''): Promise<Sessao> {
  const r = await rodarScript(preparacao);
  if (r.status !== 'ok') throw new Error(`a preparação falhou:\n${r.stderr}`);
  return r.sessao;
}
