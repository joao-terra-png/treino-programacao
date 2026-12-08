// Fluxograma gerado a partir do pseudocódigo (programa principal). Layout recursivo: sequência = blocos
// empilhados; "se" = losango com um ramo de cada lado; laços = losango com a volta pela esquerda.
// Os ids dos nós são os mesmos "no" dos eventos do interpretador, então o passo a passo acende o nó certo.
import type { Cmd, Programa } from './sintaxe.ts';

export type Forma = 'terminal' | 'processo' | 'entrada' | 'saida' | 'decisao' | 'chamada';
export interface NoFluxo { id: string; forma: Forma; texto: string; linha: number; x: number; y: number; w: number; h: number }
export interface ArestaFluxo { pontos: [number, number][]; seta: boolean; rotulo?: { texto: string; x: number; y: number } }
export interface Fluxograma { nos: NoFluxo[]; arestas: ArestaFluxo[]; largura: number; altura: number }

/** Largura de um caractere na fonte monoespaçada de 13 px usada no desenho. */
export const LARGURA_CARACTERE = 7.8;
const PAD = 14, H_NO = 36, H_LOSANGO = 56, GAP = 24, GAP_H = 28, MARGEM = 22, MAX_TEXTO = 34;

interface Bloco { w: number; h: number; cx: number; nos: NoFluxo[]; arestas: ArestaFluxo[] }
const VAZIO: Bloco = { w: 0, h: 0, cx: 0, nos: [], arestas: [] };

function mover(b: Bloco, dx: number, dy: number): Bloco {
  return {
    ...b,
    nos: b.nos.map((n) => ({ ...n, x: n.x + dx, y: n.y + dy })),
    arestas: b.arestas.map((a) => ({
      ...a,
      pontos: a.pontos.map(([x, y]) => [x + dx, y + dy] as [number, number]),
      ...(a.rotulo ? { rotulo: { ...a.rotulo, x: a.rotulo.x + dx, y: a.rotulo.y + dy } } : {}),
    })),
  };
}

const cortar = (s: string) => (s.length > MAX_TEXTO ? `${s.slice(0, MAX_TEXTO - 1)}…` : s);

function no(id: string, forma: Forma, texto: string, linha: number): Bloco {
  const t = cortar(texto);
  const larguraTexto = t.length * LARGURA_CARACTERE;
  const w = forma === 'decisao' ? Math.max(100, larguraTexto + 64) : Math.max(84, larguraTexto + 2 * PAD + (forma === 'entrada' || forma === 'saida' ? 20 : 0));
  const h = forma === 'decisao' ? H_LOSANGO : H_NO;
  return { w, h, cx: w / 2, nos: [{ id, forma, texto: t, linha, x: 0, y: 0, w, h }], arestas: [] };
}

function sequencia(blocos: Bloco[]): Bloco {
  const bs = blocos.filter((b) => b.h > 0);
  if (!bs.length) return VAZIO;
  const L = Math.max(...bs.map((b) => b.cx));
  const R = Math.max(...bs.map((b) => b.w - b.cx));
  const nos: NoFluxo[] = [];
  const arestas: ArestaFluxo[] = [];
  let y = 0;
  bs.forEach((b, k) => {
    if (k > 0) { arestas.push({ pontos: [[L, y], [L, y + GAP]], seta: true }); y += GAP; }
    const m = mover(b, L - b.cx, y);
    nos.push(...m.nos);
    arestas.push(...m.arestas);
    y += b.h;
  });
  return { w: L + R, h: y, cx: L, nos, arestas };
}

/** Losango com o ramo V à direita e o F à esquerda, que se juntam embaixo. */
function decisao(d: Bloco, v: Bloco, f: Bloco): Bloco {
  const a = d.w / 2, meio = d.h / 2;
  const cx = 0; // coordenadas relativas ao centro; ajusta no fim
  const xr = cx + Math.max(a + 10, v.h ? GAP_H / 2 + v.cx : a + 10);
  const xl = cx - Math.max(a + 10, f.h ? GAP_H / 2 + (f.w - f.cx) : a + 10);
  const y0 = d.h + GAP / 2;
  const yb = y0 + Math.max(v.h, f.h) + GAP;
  const nos: NoFluxo[] = [...mover(d, cx - a, 0).nos];
  const arestas: ArestaFluxo[] = [];
  const ramo = (x: number, b: Bloco, rotulo: string, lado: 1 | -1) => {
    const inicio: [number, number] = [cx + lado * a, meio];
    const rot = { texto: rotulo, x: cx + lado * (a + 8), y: meio - 7 };
    if (b.h) {
      arestas.push({ pontos: [inicio, [x, meio], [x, y0]], seta: true, rotulo: rot });
      const m = mover(b, x - b.cx, y0);
      nos.push(...m.nos);
      arestas.push(...m.arestas);
      arestas.push({ pontos: [[x, y0 + b.h], [x, yb], [cx, yb]], seta: false });
    } else {
      arestas.push({ pontos: [inicio, [x, meio], [x, yb], [cx, yb]], seta: false, rotulo: rot });
    }
  };
  ramo(xr, v, 'V', 1);
  ramo(xl, f, 'F', -1);
  const minX = Math.min(cx - a, xl - (f.h ? f.cx : 0));
  const maxX = Math.max(cx + a, xr + (v.h ? v.w - v.cx : 0));
  return mover({ w: maxX - minX, h: yb, cx: cx - minX, nos, arestas }, -minX, 0);
}

/** Laço com teste no começo (enquanto/para): V desce para o corpo, a volta sobe pela esquerda, F sai pela direita. */
function lacoNoComeco(d: Bloco, corpo: Bloco): Bloco {
  const a = d.w / 2, meio = d.h / 2;
  const y0 = d.h + GAP;
  const fimCorpo = y0 + corpo.h;
  const yVolta = fimCorpo + GAP / 1.5;
  const ySaida = yVolta + GAP;
  const xVolta = -Math.max(a, corpo.h ? corpo.cx : 0) - MARGEM;
  const xSaida = Math.max(a, corpo.h ? corpo.w - corpo.cx : 0) + MARGEM;
  const nos: NoFluxo[] = [...mover(d, -a, 0).nos];
  const arestas: ArestaFluxo[] = [];
  if (corpo.h) {
    arestas.push({ pontos: [[0, d.h], [0, y0]], seta: true, rotulo: { texto: 'V', x: 8, y: d.h + 14 } });
    const m = mover(corpo, -corpo.cx, y0);
    nos.push(...m.nos);
    arestas.push(...m.arestas);
    arestas.push({ pontos: [[0, fimCorpo], [0, yVolta], [xVolta, yVolta], [xVolta, meio], [-a, meio]], seta: true });
  } else {
    arestas.push({ pontos: [[0, d.h], [0, yVolta], [xVolta, yVolta], [xVolta, meio], [-a, meio]], seta: true, rotulo: { texto: 'V', x: 8, y: d.h + 14 } });
  }
  arestas.push({ pontos: [[a, meio], [xSaida, meio], [xSaida, ySaida], [0, ySaida]], seta: false, rotulo: { texto: 'F', x: a + 8, y: meio - 7 } });
  return mover({ w: xSaida - xVolta, h: ySaida, cx: -xVolta, nos, arestas }, -xVolta, 0);
}

/** repita … ate: corpo primeiro, losango embaixo; F volta para o começo do corpo, V sai. */
function lacoNoFim(corpo: Bloco, d: Bloco): Bloco {
  const a = d.w / 2;
  const topo = GAP / 1.5;
  const yD = topo + corpo.h + (corpo.h ? GAP : 0);
  const xVolta = -Math.max(a, corpo.h ? corpo.cx : 0) - MARGEM;
  const largDir = Math.max(a, corpo.h ? corpo.w - corpo.cx : 0);
  const nos: NoFluxo[] = [];
  const arestas: ArestaFluxo[] = [{ pontos: [[0, 0], [0, topo]], seta: false }];
  if (corpo.h) {
    const m = mover(corpo, -corpo.cx, topo);
    nos.push(...m.nos);
    arestas.push(...m.arestas);
    arestas.push({ pontos: [[0, topo + corpo.h], [0, yD]], seta: true });
  }
  nos.push(...mover(d, -a, yD).nos);
  arestas.push({ pontos: [[-a, yD + d.h / 2], [xVolta, yD + d.h / 2], [xVolta, topo / 2], [0, topo / 2]], seta: true, rotulo: { texto: 'F', x: -a - 14, y: yD + d.h / 2 - 7 } });
  const fim = yD + d.h;
  arestas.push({ pontos: [[0, fim], [0, fim + GAP / 2]], seta: false, rotulo: { texto: 'V', x: 8, y: fim + 12 } });
  return mover({ w: largDir - xVolta, h: fim + GAP / 2, cx: -xVolta, nos, arestas }, -xVolta, 0);
}

const seta = (s: string) => s.replace(/<-/g, '←');

function bloco(c: Cmd): Bloco {
  const id = String(c.id);
  switch (c.k) {
    case 'atrib': return no(id, 'processo', seta(c.fonte), c.linha);
    case 'leia': return no(id, 'entrada', c.fonte, c.linha);
    case 'escreva': return no(id, 'saida', c.fonte, c.linha);
    case 'chamada': return no(id, 'chamada', c.fonte, c.linha);
    case 'retorne': case 'interrompa': return no(id, 'processo', c.fonte, c.linha);
    case 'se': return decisao(no(id, 'decisao', c.cond.fonte, c.linha), sequencia(c.entao.map(bloco)), sequencia((c.senao ?? []).map(bloco)));
    case 'enquanto': return lacoNoComeco(no(id, 'decisao', c.cond.fonte, c.linha), sequencia(c.corpo.map(bloco)));
    case 'repita': return lacoNoFim(sequencia(c.corpo.map(bloco)), no(`${id}:ate`, 'decisao', c.cond.fonte, c.linhaAte));
    case 'para': {
      const nome = c.fonte.split(/\s+/)[1] ?? 'i';
      const passo = c.passo ? c.passo.fonte : '1';
      const desce = c.passo?.fonte.trim().startsWith('-');
      const ini = no(`${id}:ini`, 'processo', `${nome} ← ${c.de.fonte}`, c.linha);
      const cond = no(id, 'decisao', `${nome} ${desce ? '>=' : '<='} ${c.ate.fonte}`, c.linha);
      const inc = no(`${id}:inc`, 'processo', `${nome} ← ${nome} + ${passo}`, c.linhaFim);
      return sequencia([ini, lacoNoComeco(cond, sequencia([...c.corpo.map(bloco), inc]))]);
    }
    case 'escolha': {
      let resto = sequencia((c.outro ?? []).map(bloco));
      for (let k = c.casos.length - 1; k >= 0; k--) {
        const caso = c.casos[k]!;
        const d = no(`${id}:c${k}`, 'decisao', `${c.expr.fonte} = ${caso.valores.map((v) => v.fonte).join(', ')}`, caso.linha);
        resto = decisao(d, sequencia(caso.corpo.map(bloco)), resto);
      }
      return resto;
    }
  }
}

const MARGEM_DESENHO = 12;

export function gerarFluxograma(prog: Programa): Fluxograma {
  const b = sequencia([
    no('inicio', 'terminal', 'início', prog.linhaInicio),
    ...prog.corpo.map(bloco),
    no('fim', 'terminal', 'fim', prog.linhaFim),
  ]);
  const m = mover(b, MARGEM_DESENHO, MARGEM_DESENHO);
  return { nos: m.nos, arestas: m.arestas, largura: b.w + 2 * MARGEM_DESENHO, altura: b.h + 2 * MARGEM_DESENHO };
}
