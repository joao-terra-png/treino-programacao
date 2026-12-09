// Layout das árvores: as folhas ficam lado a lado da esquerda para a direita e cada pai fica no meio dos filhos.
// Nas binárias, um filho vazio com irmão ocupa uma vaga pequena, para o filho único aparecer à esquerda ou à direita.
import type { DesenhoArvore, NoArvore } from './tipos.ts';

export interface PosNo { x: number; y: number; w: number }

export const ALTURA_NIVEL = 64, TOPO_ARVORE = 34;
const VAO = 12, VAGA = 30;

export const larguraNo = (n: NoArvore) => Math.max(34, n.valor.length * 9 + 16);

export function layoutArvore(d: DesenhoArvore): { pos: Map<string, PosNo>; largura: number; altura: number } {
  const por = new Map(d.nos.map((n) => [n.id, n]));
  const pos = new Map<string, PosNo>();
  let cursor = 0, prof = 0;

  const coloca = (id: string, nivel: number): number => {
    const n = por.get(id)!;
    const w = larguraNo(n);
    pos.set(id, { x: 0, y: TOPO_ARVORE + nivel * ALTURA_NIVEL, w }); // marca como visitado (evita ciclos)
    prof = Math.max(prof, nivel);
    const algumFilho = n.filhos.some((f) => f !== null && por.has(f));
    const centros: number[] = [];
    if (algumFilho) {
      for (const f of n.filhos) {
        if (f !== null && por.has(f) && !pos.has(f)) centros.push(coloca(f, nivel + 1));
        else if (f === null && d.binaria) { centros.push(cursor + VAGA / 2); cursor += VAGA + VAO; }
      }
    }
    let x: number;
    if (!centros.length) { x = cursor + w / 2; cursor += w + VAO; }
    else {
      x = (centros[0]! + centros[centros.length - 1]!) / 2;
      // shortcut: só evita que um pai largo invada a subárvore seguinte, não a anterior (raro: B-tree com filhos estreitos).
      cursor = Math.max(cursor, x + w / 2 + VAO);
    }
    pos.get(id)!.x = x;
    return x;
  };
  for (const r of d.raizes) if (por.has(r) && !pos.has(r)) { coloca(r, 0); cursor += VAO * 2; }
  return { pos, largura: Math.max(60, cursor - VAO * 2), altura: TOPO_ARVORE + prof * ALTURA_NIVEL + 40 };
}
