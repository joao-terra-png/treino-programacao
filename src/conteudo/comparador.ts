// Comparação da saída do programa com a esperada.
// Tolerante a espaços no fim das linhas, a "\r\n" e a quebras de linha no final — o resto
// precisa bater exatamente (inclusive maiúsculas e espaços no meio da linha).

/** Normaliza para comparar: "\r\n" -> "\n", sem espaços no fim das linhas nem linhas vazias no fim. */
export function normalizarSaida(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}

export interface Diferenca {
  /** Primeira linha diferente (começa em 1). */
  linha: number;
  /** null = a saída acabou antes dessa linha. */
  esperado: string | null;
  obtido: string | null;
  /** Explicação curta quando a diferença tem cara de detalhe. */
  dica?: string;
}

export type Comparacao = { iguais: true } | { iguais: false; diferenca: Diferenca };

function dicaPara(esperado: string | null, obtido: string | null): string | undefined {
  if (esperado === null) return 'Seu programa imprimiu linhas a mais.';
  if (obtido === null) return 'Seu programa imprimiu linhas a menos.';
  if (esperado.replace(/\s+/g, ' ').trim() === obtido.replace(/\s+/g, ' ').trim()) return 'Só a quantidade de espaços é diferente.';
  if (esperado.toLowerCase() === obtido.toLowerCase()) return 'Só as maiúsculas/minúsculas são diferentes.';
  if (esperado.replace(',', '.') === obtido.replace(',', '.')) return 'Confira o separador decimal (ponto ou vírgula).';
  return undefined;
}

export function compararSaida(esperada: string, obtida: string): Comparacao {
  const e = normalizarSaida(esperada);
  const o = normalizarSaida(obtida);
  if (e === o) return { iguais: true };
  const le = e === '' ? [] : e.split('\n');
  const lo = o === '' ? [] : o.split('\n');
  let i = 0;
  while (i < le.length && i < lo.length && le[i] === lo[i]) i++;
  const esperado = le[i] ?? null;
  const obtido = lo[i] ?? null;
  const dica = dicaPara(esperado, obtido);
  return { iguais: false, diferenca: { linha: i + 1, esperado, obtido, ...(dica ? { dica } : {}) } };
}
