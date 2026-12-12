// Arena do robô (Fase 17): texto de uma peça por linha, em centímetros, com y para cima (como na matemática, para as
// contas de odometria saírem iguais às do livro). Mesma ideia do circuito em texto (decisão 92): é o que o editor,
// os exercícios e o localStorage guardam.
//
//   arena 200 120            largura e altura (as bordas são paredes)
//   inicio 30 25 0           x y ângulo em graus (0 = para a direita, anti-horário)
//   linha 30 25 120 25 ...   fita preta (pares x y)
//   parede 0 60 80 60        segmento
//   caixa 90 40 20 30        obstáculo: canto de baixo à esquerda, largura e altura
//   objeto 150 90            para coletar
//   chegada 180 100 10       círculo: x y raio
//   vaga 150 20 30 24 90     retângulo (como a caixa) e o ângulo em que o robô deve parar
//   tempo 20s                limite (padrão 30 s)
//   ruido 0.03               ruído dos sensores (fração da escala)
//   objetivo chegar          chegar | coletar | estacionar | linha 90 | batidas 0 | posicao x y r | angulo a tol

export interface Ponto { x: number; y: number }
export interface Caixa { x: number; y: number; w: number; h: number }

export type Objetivo =
  | { tipo: 'chegar' }
  | { tipo: 'coletar' }
  | { tipo: 'estacionar' }
  | { tipo: 'linha'; porcento: number }
  | { tipo: 'batidas'; maximo: number }
  | { tipo: 'posicao'; x: number; y: number; r: number }
  | { tipo: 'angulo'; graus: number; tolerancia: number };

export interface Arena {
  largura: number;
  altura: number;
  inicio: { x: number; y: number; ang: number };
  linhas: Ponto[][];
  paredes: [Ponto, Ponto][];
  caixas: Caixa[];
  objetos: Ponto[];
  chegada: { x: number; y: number; r: number } | null;
  vaga: (Caixa & { ang: number }) | null;
  tempo: number;
  ruido: number;
  objetivos: Objetivo[];
}

export class ErroArena extends Error {}

export const TEMPO_PADRAO = 30;

export function arenaVazia(largura = 200, altura = 120): Arena {
  return { largura, altura, inicio: { x: 30, y: altura / 2, ang: 0 }, linhas: [], paredes: [], caixas: [], objetos: [], chegada: null, vaga: null, tempo: TEMPO_PADRAO, ruido: 0, objetivos: [] };
}

function numeros(partes: string[], n: number | 'pares', linha: number, nome: string): number[] {
  const v = partes.map((p) => Number(p.replace(',', '.')));
  if (v.some((x) => !Number.isFinite(x))) throw new ErroArena(`linha ${linha}: "${nome}" só aceita números`);
  if (n === 'pares' ? v.length < 4 || v.length % 2 : v.length !== n) {
    throw new ErroArena(`linha ${linha}: "${nome}" precisa de ${n === 'pares' ? 'pelo menos dois pontos (x y x y …)' : `${n} números`}`);
  }
  return v;
}

function lerObjetivo(partes: string[], linha: number): Objetivo {
  const [tipo, ...resto] = partes;
  const n = (k: number) => numeros(resto, k, linha, `objetivo ${tipo}`);
  switch (tipo) {
    case 'chegar': case 'coletar': case 'estacionar': n(0); return { tipo };
    case 'linha': return { tipo, porcento: n(1)[0]! };
    case 'batidas': return { tipo, maximo: n(1)[0]! };
    case 'posicao': { const [x, y, r] = n(3); return { tipo, x: x!, y: y!, r: r! }; }
    case 'angulo': { const [graus, tolerancia] = n(2); return { tipo, graus: graus!, tolerancia: tolerancia! }; }
    default: throw new ErroArena(`linha ${linha}: objetivo desconhecido "${tipo ?? ''}" (use chegar, coletar, estacionar, linha, batidas, posicao ou angulo)`);
  }
}

export function lerArena(texto: string): Arena {
  let a: Arena | null = null;
  const linhas = texto.split('\n');
  linhas.forEach((bruta, i) => {
    const ln = i + 1;
    const limpa = bruta.replace(/#.*/, '').trim();
    if (!limpa) return;
    const [cmd, ...p] = limpa.split(/[\s,]+/);
    if (cmd === 'arena') {
      const [w, h] = numeros(p, 2, ln, 'arena');
      if (w! < 40 || h! < 40 || w! > 1000 || h! > 1000) throw new ErroArena(`linha ${ln}: a arena tem de 40 a 1000 cm de lado`);
      a = arenaVazia(w, h);
      return;
    }
    if (!a) throw new ErroArena(`linha ${ln}: a primeira linha é "arena largura altura"`);
    const ar: Arena = a;
    switch (cmd) {
      case 'inicio': { const [x, y, ang] = numeros(p, 3, ln, cmd); ar.inicio = { x: x!, y: y!, ang: ang! }; break; }
      case 'linha': { const v = numeros(p, 'pares', ln, cmd); const pts: Ponto[] = []; for (let k = 0; k < v.length; k += 2) pts.push({ x: v[k]!, y: v[k + 1]! }); ar.linhas.push(pts); break; }
      case 'parede': { const [x1, y1, x2, y2] = numeros(p, 4, ln, cmd); ar.paredes.push([{ x: x1!, y: y1! }, { x: x2!, y: y2! }]); break; }
      case 'caixa': { const [x, y, w, h] = numeros(p, 4, ln, cmd); if (w! <= 0 || h! <= 0) throw new ErroArena(`linha ${ln}: a caixa precisa de largura e altura positivas`); ar.caixas.push({ x: x!, y: y!, w: w!, h: h! }); break; }
      case 'objeto': { const [x, y] = numeros(p, 2, ln, cmd); ar.objetos.push({ x: x!, y: y! }); break; }
      case 'chegada': { const [x, y, r] = numeros(p, 3, ln, cmd); ar.chegada = { x: x!, y: y!, r: r! }; break; }
      case 'vaga': { const [x, y, w, h, ang] = numeros(p, 5, ln, cmd); ar.vaga = { x: x!, y: y!, w: w!, h: h!, ang: ang! }; break; }
      case 'tempo': {
        const m = /^(\d+(?:[.,]\d+)?)\s*s?$/.exec(p.join(''));
        if (!m) throw new ErroArena(`linha ${ln}: use "tempo 20s"`);
        ar.tempo = Number(m[1]!.replace(',', '.'));
        if (ar.tempo <= 0 || ar.tempo > 300) throw new ErroArena(`linha ${ln}: o tempo vai de 0 a 300 s`);
        break;
      }
      case 'ruido': { const [r] = numeros(p, 1, ln, cmd); if (r! < 0 || r! > 0.5) throw new ErroArena(`linha ${ln}: o ruído vai de 0 a 0.5`); ar.ruido = r!; break; }
      case 'objetivo': ar.objetivos.push(lerObjetivo(p, ln)); break;
      default: throw new ErroArena(`linha ${ln}: não conheço "${cmd}" (use inicio, linha, parede, caixa, objeto, chegada, vaga, tempo, ruido ou objetivo)`);
    }
  });
  if (!a) throw new ErroArena('a arena está vazia: comece com "arena largura altura"');
  const ar: Arena = a;
  for (const o of ar.objetivos) {
    if (o.tipo === 'chegar' && !ar.chegada) throw new ErroArena('o objetivo "chegar" precisa de uma "chegada"');
    if (o.tipo === 'coletar' && !ar.objetos.length) throw new ErroArena('o objetivo "coletar" precisa de objetos');
    if (o.tipo === 'estacionar' && !ar.vaga) throw new ErroArena('o objetivo "estacionar" precisa de uma "vaga"');
    if (o.tipo === 'linha' && !ar.linhas.length) throw new ErroArena('o objetivo "linha" precisa de uma linha');
  }
  return ar;
}

const n = (v: number) => String(Math.round(v * 10) / 10);

export function textoDoObjetivo(o: Objetivo): string {
  switch (o.tipo) {
    case 'linha': return `linha ${n(o.porcento)}`;
    case 'batidas': return `batidas ${n(o.maximo)}`;
    case 'posicao': return `posicao ${n(o.x)} ${n(o.y)} ${n(o.r)}`;
    case 'angulo': return `angulo ${n(o.graus)} ${n(o.tolerancia)}`;
    default: return o.tipo;
  }
}

/** O texto de volta (o editor desenha e reescreve; comentários não sobrevivem). */
export function textoDaArena(a: Arena): string {
  const l = [`arena ${n(a.largura)} ${n(a.altura)}`, `inicio ${n(a.inicio.x)} ${n(a.inicio.y)} ${n(a.inicio.ang)}`];
  for (const pts of a.linhas) l.push(`linha ${pts.map((p) => `${n(p.x)} ${n(p.y)}`).join(' ')}`);
  for (const [p, q] of a.paredes) l.push(`parede ${n(p.x)} ${n(p.y)} ${n(q.x)} ${n(q.y)}`);
  for (const c of a.caixas) l.push(`caixa ${n(c.x)} ${n(c.y)} ${n(c.w)} ${n(c.h)}`);
  for (const o of a.objetos) l.push(`objeto ${n(o.x)} ${n(o.y)}`);
  if (a.chegada) l.push(`chegada ${n(a.chegada.x)} ${n(a.chegada.y)} ${n(a.chegada.r)}`);
  if (a.vaga) l.push(`vaga ${n(a.vaga.x)} ${n(a.vaga.y)} ${n(a.vaga.w)} ${n(a.vaga.h)} ${n(a.vaga.ang)}`);
  if (a.tempo !== TEMPO_PADRAO) l.push(`tempo ${n(a.tempo)}s`);
  if (a.ruido) l.push(`ruido ${a.ruido}`);
  for (const o of a.objetivos) l.push(`objetivo ${textoDoObjetivo(o)}`);
  return l.join('\n') + '\n';
}

/** Como o objetivo aparece para o aluno. */
export function descreverObjetivo(o: Objetivo, a: Arena): string {
  switch (o.tipo) {
    case 'chegar': return `Chegar à chegada em até ${n(a.tempo)} s`;
    case 'coletar': return `Coletar ${a.objetos.length === 1 ? 'o objeto' : `os ${a.objetos.length} objetos`} em até ${n(a.tempo)} s`;
    case 'estacionar': return `Parar dentro da vaga, virado para ${n(a.vaga?.ang ?? 0)}° (± 15°)`;
    case 'linha': return `Ficar na linha em pelo menos ${n(o.porcento)}% do caminho`;
    case 'batidas': return o.maximo === 0 ? 'Nenhuma batida' : `No máximo ${n(o.maximo)} batida${o.maximo === 1 ? '' : 's'}`;
    case 'posicao': return `Parar a até ${n(o.r)} cm de (${n(o.x)}, ${n(o.y)})`;
    case 'angulo': return `Parar virado para ${n(o.graus)}° (± ${n(o.tolerancia)}°)`;
  }
}

// ------------------------------------------------------------ geometria

export function distanciaAoSegmento(p: Ponto, a: Ponto, b: Ponto): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function distanciaALinhas(p: Ponto, linhas: Ponto[][]): number {
  let d = Infinity;
  for (const pts of linhas) for (let i = 1; i < pts.length; i++) d = Math.min(d, distanciaAoSegmento(p, pts[i - 1]!, pts[i]!));
  return d;
}

/** Todos os segmentos que batem: paredes, lados das caixas e as bordas da arena. */
export function segmentosSolidos(a: Arena): [Ponto, Ponto][] {
  const s: [Ponto, Ponto][] = [...a.paredes];
  const ret = (x: number, y: number, w: number, h: number) => {
    const p = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
    for (let i = 0; i < 4; i++) s.push([p[i]!, p[(i + 1) % 4]!]);
  };
  for (const c of a.caixas) ret(c.x, c.y, c.w, c.h);
  ret(0, 0, a.largura, a.altura);
  return s;
}

/** Distância do ponto, andando na direção `ang` (rad), até o primeiro segmento (Infinity se nenhum). */
export function raio(p: Ponto, ang: number, segmentos: [Ponto, Ponto][]): number {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let melhor = Infinity;
  for (const [a, b] of segmentos) {
    const ex = b.x - a.x, ey = b.y - a.y;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / den;
    const u = ((a.x - p.x) * dy - (a.y - p.y) * dx) / den;
    if (t >= 0 && u >= 0 && u <= 1 && t < melhor) melhor = t;
  }
  return melhor;
}

/** Ângulo em graus entre -180 e 180. */
export function normalizarGraus(g: number): number {
  return ((((g + 180) % 360) + 360) % 360) - 180;
}
