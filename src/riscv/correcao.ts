// Correção "riscv" (estado final de registradores/memória e saída): o código do aluno e a solução rodam com a
// mesma preparação e o estado conferido (`conferir`) é comparado. Como no SQL (decisão 61), a solução é a fonte
// da verdade. Caso 1: o programa como está; cada "variação" muda o estado inicial e vira um caso oculto.
import { compararSaida } from '../conteudo/comparador.ts';
import type { ResultadoCaso, ResultadoCorrecao } from '../conteudo/correcao.ts';
import type { Exercicio } from '../conteudo/schema.ts';
import type { Diagnostic } from '../runners/types.ts';
import type { Ferramentas } from './montador.ts';
import { descreverEstado, executarRiscv, lerConferir } from './nucleo.ts';
import { rastrear } from '../organizacao/rastro.ts';
import { OPCOES_PADRAO, simularPipeline } from '../organizacao/pipeline.ts';

/** Bolhas por dependência de dados (forwarding ligado) do programa como está, sem a preparação dos casos. */
export function bolhasDoPrograma(f: Ferramentas, codigo: string): number | undefined {
  const r = rastrear(f, codigo);
  return r.erro || r.truncado ? undefined : simularPipeline(r.instrucoes, OPCOES_PADRAO).bolhasDados;
}

type ExRiscv = Pick<Exercicio, 'conferir' | 'variacoes' | 'entrada' | 'solucao'>;

export function casosRiscv(ex: ExRiscv): { preparacao: string; oculto: boolean }[] {
  return [{ preparacao: '', oculto: false }, ...(ex.variacoes ?? []).map((v) => ({ preparacao: v, oculto: true }))];
}

export function corrigirRiscv(ex: ExRiscv, codigo: string, f: Ferramentas, envio: boolean): ResultadoCorrecao {
  const itens = lerConferir(ex.conferir ?? '');
  if (typeof itens === 'string') throw new Error(`"conferir" inválido: ${itens}`);
  const casos = casosRiscv(ex).filter((c) => envio || !c.oculto);
  const comBolhas = itens.some((it) => it.tipo === 'bolhas');
  const bolhasSol = comBolhas ? bolhasDoPrograma(f, ex.solucao.riscv ?? '') : undefined;
  const bolhasAluno = comBolhas ? bolhasDoPrograma(f, codigo) : undefined;
  const resultados: ResultadoCaso[] = [];
  let diagnostics: Diagnostic[] = [];
  for (let i = 0; i < casos.length; i++) {
    const { preparacao, oculto } = casos[i]!;
    const sol = executarRiscv(f, ex.solucao.riscv ?? '', ex.entrada ?? '', preparacao);
    if (sol.r.status !== 'ok' || !sol.maquina) throw new Error(`a solução de referência falhou no caso ${i + 1}: ${sol.r.stderr}`);
    const esperado = descreverEstado(sol.maquina, itens, bolhasSol).join('\n');
    const { r, maquina } = executarRiscv(f, codigo, ex.entrada ?? '', preparacao);
    if (!diagnostics.length && r.diagnostics?.length) diagnostics = r.diagnostics;
    const entrada = oculto ? preparacao : ex.entrada ? `Entrada das ecalls:\n${ex.entrada}` : 'O programa como está (com o .data do código)';
    const base = { indice: i, oculto, entrada, esperado, timeMs: r.timeMs };
    if (r.status !== 'ok' || !maquina) {
      resultados.push({ ...base, veredito: r.status === 'ok' ? 'runtime_error' : r.status, obtido: r.stdout, stderr: r.stderr });
      if (r.status === 'compile_error' || r.status === 'timeout') break;
      continue;
    }
    const obtido = descreverEstado(maquina, itens, bolhasAluno).join('\n');
    const c = compararSaida(esperado, obtido);
    resultados.push({
      ...base, obtido, stderr: '', veredito: c.iguais ? 'aceito' : 'resposta_errada',
      ...(c.iguais ? {} : { diferenca: c.diferenca }),
    });
  }
  const falha = resultados.find((c) => c.veredito !== 'aceito');
  return {
    veredito: falha ? falha.veredito : 'aceito', casos: resultados, naoExecutados: casos.length - resultados.length,
    timeMs: Math.max(0, ...resultados.map((c) => c.timeMs)), diagnostics,
  };
}
