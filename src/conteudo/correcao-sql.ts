// Correção dos exercícios de SQL (correcao "sql"): o código do aluno e a solução rodam no mesmo banco e a
// última tabela de cada um é comparada (src/runners/sql-nucleo.ts). Não há saída escrita à mão: a solução é a
// fonte da verdade. O caso 1 é o banco do enunciado; cada "variação" muda os dados e vira um caso oculto.
// O resultado tem a forma da correção pela saída: histórico, estatísticas e backup funcionam sem mudança.
import type { Executar, ResultadoCaso, ResultadoCorrecao } from './correcao.ts';
import type { Exercicio } from './schema.ts';
import { compararTabelas, formatarTabela } from '../runners/sql-nucleo.ts';
import type { Diagnostic } from '../runners/types.ts';

/** Preparação de cada caso (a "entrada" do runner de SQL): o banco e as mudanças da variação. */
export function casosSql(ex: Pick<Exercicio, 'banco' | 'variacoes'>): { entrada: string; oculto: boolean }[] {
  const banco = ex.banco ? `.banco ${ex.banco}\n` : '';
  return [{ entrada: banco, oculto: false }, ...(ex.variacoes ?? []).map((v) => ({ entrada: banco + v, oculto: true }))];
}

/** O código que roda: o do aluno e, nos exercícios que mudam o banco, a consulta que confere o resultado. */
const comConferir = (codigo: string, conferir?: string) => (conferir ? `${codigo}\n;\n${conferir}` : codigo);

// shortcut: ORDER BY em qualquer lugar da solução (até numa subconsulta) faz a ordem contar; basta para o conteúdo daqui.
const temOrderBy = (sql: string) => /\border\s+by\b/i.test(sql.replace(/--[^\n]*/g, ''));

export async function corrigirSql(
  ex: Pick<Exercicio, 'banco' | 'variacoes' | 'conferir' | 'solucao' | 'tempoLimiteMs'>,
  codigo: string,
  executar: Executar,
  envio: boolean,
): Promise<ResultadoCorrecao> {
  const solucao = ex.solucao.sql ?? '';
  const ordenado = temOrderBy(ex.conferir ?? solucao);
  const casos = casosSql(ex).filter((c) => envio || !c.oculto);
  const resultados: ResultadoCaso[] = [];
  let diagnostics: Diagnostic[] = [];
  for (let i = 0; i < casos.length; i++) {
    const { entrada, oculto } = casos[i]!;
    const descricao = ex.banco ? `Banco "${ex.banco}"${oculto ? ' com outros dados' : ''}` : 'Banco vazio';
    const esp = await executar('sql', comConferir(solucao, ex.conferir), entrada, ex.tempoLimiteMs);
    const r = await executar('sql', comConferir(codigo, ex.conferir), entrada, ex.tempoLimiteMs);
    if (!diagnostics.length && r.diagnostics?.length) diagnostics = r.diagnostics;
    const esperada = esp.tabelas?.at(-1);
    if (esp.status !== 'ok' || !esperada) throw new Error(`a solução de referência falhou no caso ${i + 1}: ${esp.stderr || 'nenhuma tabela'}`);
    const obtida = r.tabelas?.at(-1);
    const base = { indice: i, oculto, entrada: descricao, esperado: formatarTabela(esperada), obtido: r.stdout, timeMs: r.timeMs };
    if (r.status !== 'ok') resultados.push({ ...base, veredito: r.status, stderr: r.stderr });
    else if (!obtida) resultados.push({ ...base, veredito: 'resposta_errada', stderr: 'Seu código não devolveu nenhuma tabela: faltou o SELECT?' });
    else {
      const diferenca = compararTabelas(esperada, obtida, ordenado);
      resultados.push({ ...base, veredito: diferenca ? 'resposta_errada' : 'aceito', stderr: diferenca ?? '' });
    }
    const v = resultados.at(-1)!.veredito;
    if (v === 'compile_error' || v === 'timeout') break;
  }
  const falha = resultados.find((c) => c.veredito !== 'aceito');
  return {
    veredito: falha ? falha.veredito : 'aceito', casos: resultados, naoExecutados: casos.length - resultados.length,
    timeMs: Math.max(0, ...resultados.map((c) => c.timeMs)), diagnostics,
  };
}
