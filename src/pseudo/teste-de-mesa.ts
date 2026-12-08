// Teste de mesa gerado pelo interpretador: cada passo que muda uma variável acompanhada, testa uma
// condição ou escreve algo vira uma linha da tabela. O aluno preenche o valor; a correção compara.
import { rastrear } from './execucao.ts';

export const COLUNA_CONDICAO = 'condição';
export const COLUNA_SAIDA = 'saída';

export interface LinhaMesa {
  /** Linha do código executada. */
  linha: number;
  /** O comando (ex.: "soma <- soma + i", "i <= n"), para o aluno saber de onde veio a linha da tabela. */
  comando: string;
  /** Em que coluna está o valor desta linha (nome da variável, "condição" ou "saída"). */
  coluna: string;
  /** Valor certo, como o aluno deve escrever (V/F nas condições). */
  valor: string;
}

export interface TesteDeMesa { colunas: string[]; linhas: LinhaMesa[] }

export const MAX_LINHAS_MESA = 80;

/**
 * Monta o teste de mesa do programa com a entrada dada. `colunas` escolhe as variáveis acompanhadas
 * (padrão: todas as do programa principal, na ordem da declaração) e pode incluir "condição" e "saída".
 */
export function montarTesteDeMesa(fonte: string, entrada: string, colunas?: string[]): TesteDeMesa | { erro: string } {
  const r = rastrear(fonte, entrada, 5000);
  if (r.erro) return { erro: `${r.erro.tipo === 'sintaxe' ? 'Erro de sintaxe' : 'Erro'} na linha ${r.erro.linha}: ${r.erro.mensagem}` };
  const globais = r.programa!.globais.map((d) => r.programa!.nomes.get(d.nome) ?? d.nome);
  const temCondicao = r.eventos.some((e) => e.tipo === 'condicao' && !e.funcao);
  const temSaida = r.eventos.some((e) => e.tipo === 'escreva' && !e.funcao);
  const cols = colunas?.length ? colunas : [...globais, ...(temCondicao ? [COLUNA_CONDICAO] : []), ...(temSaida ? [COLUNA_SAIDA] : [])];
  for (const c of cols) {
    if (c !== COLUNA_CONDICAO && c !== COLUNA_SAIDA && !globais.includes(c)) return { erro: `a coluna "${c}" não é uma variável do programa (${globais.join(', ')})` };
  }
  const linhas: LinhaMesa[] = [];
  for (const e of r.eventos) {
    if (e.funcao) continue; // dentro de funções: só o efeito no programa principal entra
    if ((e.tipo === 'atrib' || e.tipo === 'leia') && cols.includes(e.variavel)) {
      linhas.push({ linha: e.linha, comando: e.tipo === 'leia' ? `leia(${e.variavel})` : e.texto.replace(/<-/g, '←'), coluna: e.variavel, valor: e.valor });
    } else if (e.tipo === 'condicao' && cols.includes(COLUNA_CONDICAO)) {
      linhas.push({ linha: e.linha, comando: e.texto, coluna: COLUNA_CONDICAO, valor: e.resultado ? 'V' : 'F' });
    } else if (e.tipo === 'escreva' && cols.includes(COLUNA_SAIDA)) {
      linhas.push({ linha: e.linha, comando: 'escreva', coluna: COLUNA_SAIDA, valor: e.texto.replace(/\n$/, '') });
    }
  }
  if (linhas.length > MAX_LINHAS_MESA) return { erro: `o teste de mesa teria ${linhas.length} linhas (máximo ${MAX_LINHAS_MESA}): use uma entrada menor` };
  if (!linhas.length) return { erro: 'nenhuma linha no teste de mesa (as colunas escolhidas nunca mudam)' };
  return { colunas: cols, linhas };
}

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Compara a resposta do aluno com o valor certo, sem ligar para aspas, maiúsculas em V/F e "3" × "3.0". */
export function valorCorreto(certo: string, resposta: string): boolean {
  const a = certo.trim(), b = resposta.trim();
  if (a === b) return true;
  const logico = (s: string) => {
    const n = semAcento(s);
    return n === 'v' || n === 'verdadeiro' ? 'V' : n === 'f' || n === 'falso' ? 'F' : null;
  };
  if (logico(a) && logico(a) === logico(b)) return true;
  const semAspas = (s: string) => (/^".*"$/.test(s) || /^'.*'$/.test(s) ? s.slice(1, -1) : s);
  if (semAspas(a) === semAspas(b)) return true;
  const num = (s: string) => (/^[+-]?(\d+([.,]\d+)?|[.,]\d+)$/.test(s) ? Number(s.replace(',', '.')) : NaN);
  return !Number.isNaN(num(a)) && num(a) === num(b);
}
