// Protoboard de 30 colunas: furos a–e de cada coluna ligados entre si, f–j também (o vão do meio separa as duas
// metades), e as trilhas de alimentação + e − de cima (S) e de baixo (I) ligadas no comprimento todo.
// Nomes dos furos: "a5", "j30", "S+12" (trilha + de cima, coluna 12), "I-3". Puro e testado.

export const COLUNAS = 30;
export const LINHAS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'] as const;
export const TRILHAS = ['S+', 'S-', 'I+', 'I-'] as const;

export interface Furo { linha: string; coluna: number }

export function lerFuro(nome: string): Furo {
  const m = /^(?:([a-j])|([SI][+-]))(\d{1,2})$/i.exec(nome.trim().replace('−', '-'));
  const coluna = m ? Number(m[3]) : 0;
  if (!m || coluna < 1 || coluna > COLUNAS) throw new Error(`furo "${nome}" não existe (use a1…j${COLUNAS}, S+1, S-1, I+1, I-1)`);
  return { linha: m[1] ? m[1].toLowerCase() : m[2]!.toUpperCase(), coluna };
}

/** Grupo de ligação do furo: furos do mesmo grupo estão ligados por dentro da protoboard. */
export function grupo(f: Furo): string {
  if (f.linha.length === 2) return `trilha ${f.linha}`;
  return `${'abcde'.includes(f.linha) ? 'cima' : 'baixo'} ${f.coluna}`;
}

export const nomeDoFuro = (f: Furo) => `${f.linha}${f.coluna}`;

export function ligados(a: string, b: string): boolean {
  return grupo(lerFuro(a)) === grupo(lerFuro(b));
}

/** Todos os furos ligados ao furo dado (ele incluído). */
export function furosLigados(nome: string): string[] {
  const g = grupo(lerFuro(nome));
  const todos: Furo[] = [];
  for (let c = 1; c <= COLUNAS; c++) {
    for (const l of [...LINHAS, ...TRILHAS]) todos.push({ linha: l, coluna: c });
  }
  return todos.filter((f) => grupo(f) === g).map(nomeDoFuro);
}
