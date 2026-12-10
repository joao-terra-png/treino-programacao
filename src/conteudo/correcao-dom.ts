// Correção dos exercícios Web (correcao "dom"): cada verificação roda numa página nova (iframe) com o HTML do
// aluno e confere o DOM depois de ela carregar. O resultado tem a mesma forma da correção pela saída, então
// histórico, estatísticas e backup funcionam sem mudança (a "entrada" de cada caso é a descrição da verificação).
import type { ResultadoCaso, ResultadoCorrecao, Veredito } from './correcao.ts';
import type { Verificacao } from './schema.ts';
import { montarDocumento, type ResultadoIframe } from '../runners/web-nucleo.ts';
import type { Diagnostic } from '../runners/types.ts';

/** Roda um srcdoc num iframe (no site: rodarNoIframe; no validador: o mesmo, dentro do Chrome). */
export type RodarIframe = (a: { doc: string; canal: string; tempoMs: number; largura?: number }) => Promise<ResultadoIframe>;

export function vereditoDaVerificacao(r: ResultadoIframe): { veredito: Veredito; mensagem: string } {
  if (r.status === 'navegou') {
    return { veredito: 'runtime_error', mensagem: 'A página recarregou (um formulário foi enviado sem event.preventDefault()?).' };
  }
  if (r.status === 'timeout' || !r.fim) return { veredito: 'timeout', mensagem: 'A página não respondeu a tempo.' };
  if (r.fim.ok) return { veredito: 'aceito', mensagem: '' };
  // Erro do próprio código da página explica melhor que "não achei o elemento".
  const erro = r.erros[0];
  if (erro) return { veredito: 'runtime_error', mensagem: `${erro.mensagem}${erro.linha ? ` (linha ${erro.linha})` : ''}\n${r.fim.mensagem ?? ''}`.trim() };
  return { veredito: 'resposta_errada', mensagem: r.fim.mensagem ?? 'A verificação falhou.' };
}

export async function corrigirDom(
  verificacoes: Verificacao[],
  codigo: string,
  rodar: RodarIframe,
  opcoes: { modulos?: Record<string, string>; tempoLimiteMs: number; canal: () => string },
): Promise<ResultadoCorrecao> {
  const casos: ResultadoCaso[] = [];
  const diagnostics: Diagnostic[] = [];
  for (let i = 0; i < verificacoes.length; i++) {
    const v = verificacoes[i]!;
    const canal = opcoes.canal();
    const doc = montarDocumento(codigo, { canal, verificacao: v.codigo, ...(opcoes.modulos ? { modulos: opcoes.modulos } : {}) });
    const r = await rodar({ doc, canal, tempoMs: opcoes.tempoLimiteMs, ...(v.largura ? { largura: v.largura } : {}) });
    const { veredito, mensagem } = vereditoDaVerificacao(r);
    const comLinha = r.erros.find((e) => e.linha);
    if (!diagnostics.length && comLinha) diagnostics.push({ line: comLinha.linha!, col: 1, severity: 'error', message: comLinha.mensagem });
    casos.push({
      indice: i, oculto: v.oculto, veredito, entrada: v.descricao, esperado: '', obtido: mensagem,
      stderr: r.erros.map((e) => e.mensagem).join('\n'), timeMs: r.timeMs,
    });
  }
  const falha = casos.find((c) => c.veredito !== 'aceito');
  return {
    veredito: falha ? falha.veredito : 'aceito', casos, naoExecutados: 0,
    timeMs: Math.max(0, ...casos.map((c) => c.timeMs)), diagnostics,
  };
}
