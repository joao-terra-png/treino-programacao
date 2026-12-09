// Som do player: cada passo vira uma nota cuja altura segue o valor destacado (comparar, trocar, visitar…).
// Funções puras (testadas em sonorizar.test.ts); quem toca é o Controles, com os sons ligados nas Configurações.
import type { Evento } from '../pseudo/execucao';
import type { Desenho, Destaque, Passo } from './tipos';

export type TipoNota = 'comparar' | 'trocar' | 'achar' | 'visitar';
/** `alturas` de 0 (menor valor do desenho) a 1 (maior); até duas (ex.: os dois elementos comparados). */
export interface NotaPasso { alturas: number[]; tipo: TipoNota }

// Do mais importante para o menos: num passo que troca e compara ao mesmo tempo, a troca é que soa.
const ORDEM: [Destaque, TipoNota][] = [['trocando', 'trocar'], ['comparando', 'comparar'], ['encontrado', 'achar'], ['atual', 'visitar'], ['ok', 'achar']];

interface Candidato { valor: number; escala: number[]; destaque: Destaque }

/** Valores como números; sem nenhum número (letras, palavras), a posição faz o papel do valor. */
function escalaDe(valores: (string | number)[]): number[] {
  const ns = valores.map((v) => (typeof v === 'number' ? v : Number.parseFloat(v)));
  return ns.some(Number.isFinite) ? ns : valores.map((_, k) => k);
}

function candidatos(d: Desenho): Candidato[] {
  const de = <T>(itens: T[], valor: (x: T) => string | number, destaque: (x: T) => Destaque | undefined): Candidato[] => {
    const escala = escalaDe(itens.map(valor));
    return itens.flatMap((x, k) => { const dest = destaque(x); return dest ? [{ valor: escala[k]!, escala, destaque: dest }] : []; });
  };
  switch (d.tipo) {
    case 'vetor': return de(d.valores.map((v, k) => ({ v, k })), (x) => x.v, (x) => d.destaques?.[x.k]);
    case 'arvore': return de(d.nos, (n) => n.valor, (n) => n.destaque);
    case 'lista': return de(d.nos, (n) => n.valor, (n) => n.destaque);
    // Vértices: a ordem (A, B, C…) é a altura.
    case 'grafo': return de(d.vertices, (v) => v.id, (v) => v.destaque);
    case 'tabela': {
      const cel = (d.destaques ?? []).map((x) => ({ v: d.celulas[x.l]?.[x.c] ?? '', d: x.d }));
      return de(cel, (x) => x.v, (x) => x.d).map((c) => ({ ...c, escala: escalaDe(d.celulas.flat()) }));
    }
    default: return [];
  }
}

function altura(valor: number, escala: number[]): number {
  const ok = escala.filter(Number.isFinite);
  const min = Math.min(...ok), max = Math.max(...ok);
  return max > min ? (valor - min) / (max - min) : 0.5;
}

/** A nota de um passo de visualização, ou null quando nada está destacado. */
export function notaDoPasso(p: Passo | undefined): NotaPasso | null {
  if (!p) return null;
  const cs = p.desenhos.flatMap(candidatos).filter((c) => Number.isFinite(c.valor));
  for (const [destaque, tipo] of ORDEM) {
    const sel = cs.filter((c) => c.destaque === destaque).slice(0, 2);
    if (sel.length) return { tipo, alturas: sel.map((c) => altura(c.valor, c.escala)) };
  }
  return null;
}

/** Passo a passo do pseudocódigo: condição verdadeira soa aguda, falsa grave; escrever na saída, um sino. */
export function notaDoEvento(e: Evento | undefined): NotaPasso | null {
  switch (e?.tipo) {
    case 'condicao': return { tipo: 'comparar', alturas: [e.resultado ? 0.8 : 0.2] };
    case 'atrib': case 'leia': return { tipo: 'visitar', alturas: [0.5] };
    case 'escreva': return { tipo: 'achar', alturas: [0.6] };
    default: return null;
  }
}
