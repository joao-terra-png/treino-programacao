// Layout do mapa de linhas: cada linha numa fileira só dela; a linha-filha começa na coluna da última estação da mãe,
// ligadas por uma baldeação vertical. As fileiras seguem a árvore em profundidade (a família fica junta), então nenhuma
// baldeação cruza outra linha: no meio dela só há descendentes, que começam na coluna dela ou mais à direita.

export interface LinhaMapa { id: string; de?: string; estacoes: number }
export interface LinhaPosta { id: string; fileira: number; x0: number; x1: number }
export interface Baldeacao { x: number; f0: number; f1: number }

export function layoutMapa(linhas: LinhaMapa[], passo: number): { linhas: LinhaPosta[]; baldeacoes: Baldeacao[] } {
  const ids = new Set(linhas.map((l) => l.id));
  const filhos = (id: string | undefined) => linhas.filter((l) => (l.de && ids.has(l.de) ? l.de : undefined) === id);
  const postas: LinhaPosta[] = [], baldeacoes: Baldeacao[] = [];
  const por = (l: LinhaMapa, x0: number) => {
    const p = { id: l.id, fileira: postas.length, x0, x1: x0 + Math.max(0, l.estacoes - 1) * passo };
    postas.push(p);
    const fs = filhos(l.id);
    for (const f of fs) por(f, p.x1);
    if (fs.length) baldeacoes.push({ x: p.x1, f0: p.fileira, f1: postas.find((q) => q.id === fs.at(-1)!.id)!.fileira });
  };
  for (const raiz of filhos(undefined)) por(raiz, 0);
  return { linhas: postas, baldeacoes };
}
