// Simulador de circuitos por análise nodal modificada (MNA): tensões dos nós + correntes das fontes de tensão
// num sistema linear G·x = z, resolvido por eliminação de Gauss com pivotamento parcial.
//
// - Fios e chaves fechadas são resistores de 1 mΩ (assim cada fio tem corrente, para animar e achar curtos).
// - Diodos, LEDs e o transistor usam o modelo de queda constante das contas à mão (0,7 V; LED pela cor; Vce(sat)
//   0,2 V), linear por partes: cada um tem um estado (conduz/corta; ativo/saturado) e o sistema é resolvido de novo
//   até os estados ficarem coerentes com a solução.
// - Transiente por Euler implícito (backward Euler): capacitor e indutor viram um resistor + uma fonte de corrente
//   que dependem do passo anterior. Na análise DC (regime permanente) o capacitor é aberto e o indutor um fio.
// - Partes do circuito sem ligação com o terra ficam presas a ele por um nó (a corrente nessa ligação é zero).
import { MODELOS_DIODO, LED_MAX, ehLed, terminais, chave, type Circuito, type Peca } from './circuito.ts';

const G_FIO = 1e3;
const R_ON = 0.01;
const G_ON = 1 / R_ON;
const G_OFF = 1e-9;
const VBE = 0.7;
const VCE_SAT = 0.2;
const I_CURTO = 10;

export interface Medida {
  /** Tensão entre os terminais (a − b; transistor: Vce). */
  v: number;
  /** Corrente de a para b por dentro da peça (fonte: a que ela entrega; transistor: Ic; potenciômetro: a → cursor). */
  i: number;
  /** Potência dissipada (fonte: entregue). */
  p: number;
  /** Transistor: Vbe e Ib. */
  vbe?: number;
  ib?: number;
  /** Diodo/LED conduzindo; transistor: 'corte' | 'ativo' | 'saturado'. */
  estado?: string;
}

export interface Solucao {
  t: number;
  /** Tensão de cada ponto da grade ("x,y"). */
  tensoes: Map<string, number>;
  /** Medidas de cada peça, na ordem do circuito. */
  medidas: Medida[];
  avisos: string[];
}

interface Estado {
  /** Capacitor: tensão; indutor: corrente (do passo anterior). */
  mem: number[];
  /** Diodo: conduz; transistor: [base conduz, saturado]. */
  liga: boolean[];
  sat: boolean[];
}

export class ErroSimulacao extends Error {}

/** Valor da onda quadrada no instante t. */
export function ondaQuadrada(p: Peca, t: number): number {
  const T = 1 / p.freq;
  const fase = t / T - Math.floor(t / T + 1e-9);
  return fase < p.ciclo - 1e-9 ? p.valor : 0;
}

export class Simulacao {
  readonly c: Circuito;
  readonly pontos: string[];
  /** Índice do nó de cada ponto (-1 = terra). */
  private no = new Map<string, number>();
  private n = 0;
  /** Índice da corrente de cada fonte de tensão (V e F) no vetor x. */
  private fonte = new Map<number, number>();
  private estado: Estado;
  t = 0;
  ultima: Solucao | null = null;

  constructor(c: Circuito) {
    this.c = c;
    // Pontos de terra viram o nó -1; os outros são numerados.
    const terra = new Set(c.pecas.filter((p) => p.tipo === 'G').map((p) => chave(p.a)));
    const pontos = new Set<string>();
    for (const p of c.pecas) for (const q of terminais(p)) pontos.add(chave(q));
    this.pontos = [...pontos];
    for (const k of this.pontos) this.no.set(k, terra.has(k) ? -1 : this.n++);
    let m = 0;
    c.pecas.forEach((p, i) => { if (p.tipo === 'V' || p.tipo === 'F') this.fonte.set(i, this.n + m++); });
    this.estado = {
      mem: c.pecas.map((p) => (p.tipo === 'C' || p.tipo === 'L' ? p.inicial : 0)),
      liga: c.pecas.map(() => false),
      sat: c.pecas.map(() => false),
    };
  }

  private nos(p: Peca): number[] { return terminais(p).map((q) => this.no.get(chave(q))!); }

  /**
   * Monta e resolve o sistema com os estados atuais. `dt` = 0 é a análise DC.
   * Devolve x (tensões dos nós e correntes das fontes).
   */
  private resolverLinear(dt: number, t: number): number[] {
    const N = this.n + this.fonte.size;
    const A = Array.from({ length: N }, () => new Float64Array(N));
    const z = new Float64Array(N);
    const g = (i: number, j: number, v: number) => {
      if (i >= 0) A[i]![i]! += v;
      if (j >= 0) A[j]![j]! += v;
      if (i >= 0 && j >= 0) { A[i]![j]! -= v; A[j]![i]! -= v; }
    };
    // Fonte de corrente I que sai de i e entra em j (passando por dentro da fonte).
    const fc = (i: number, j: number, I: number) => {
      if (i >= 0) z[i]! -= I;
      if (j >= 0) z[j]! += I;
    };
    // Corrente gm·(v_c − v_d) que sai de i e entra em j.
    const vccs = (i: number, j: number, c: number, d: number, gm: number) => {
      for (const [lin, s] of [[i, 1], [j, -1]] as const) {
        if (lin < 0) continue;
        if (c >= 0) A[lin]![c]! += s * gm;
        if (d >= 0) A[lin]![d]! -= s * gm;
      }
    };
    const conectar = new Uniao(this.n);
    const liga = (i: number, j: number) => conectar.unir(i, j);
    this.c.pecas.forEach((p, k) => {
      const [a = -1, b = -1, w = -1] = this.nos(p);
      switch (p.tipo) {
        case 'W': g(a, b, G_FIO); liga(a, b); break;
        case 'R': g(a, b, 1 / p.valor); liga(a, b); break;
        case 'S': if (p.fechada) { g(a, b, G_FIO); liga(a, b); } break;
        case 'P': {
          g(a, w, 1 / Math.max(p.valor * p.posicao, 0.01));
          g(w, b, 1 / Math.max(p.valor * (1 - p.posicao), 0.01));
          liga(a, w); liga(w, b);
          break;
        }
        case 'V': case 'F': {
          const x = this.fonte.get(k)!;
          if (a >= 0) { A[a]![x]! += 1; A[x]![a]! += 1; }
          if (b >= 0) { A[b]![x]! -= 1; A[x]![b]! -= 1; }
          z[x] = p.tipo === 'V' ? p.valor : ondaQuadrada(p, t);
          liga(a, b);
          break;
        }
        case 'C':
          if (dt > 0) {
            const gc = p.valor / dt;
            g(a, b, gc);
            fc(a, b, -gc * this.estado.mem[k]!);
            liga(a, b);
          }
          break;
        case 'L':
          if (dt > 0) {
            g(a, b, dt / p.valor);
            fc(a, b, this.estado.mem[k]!);
          } else g(a, b, G_FIO);
          liga(a, b);
          break;
        case 'D': {
          const vf = MODELOS_DIODO[p.modelo]!.vf;
          if (this.estado.liga[k]) { g(a, b, G_ON); fc(a, b, -G_ON * vf); } else g(a, b, G_OFF);
          liga(a, b);
          break;
        }
        case 'Q': {
          const [B, C, E] = [a, b, w];
          if (this.estado.liga[k]) {
            g(B, E, G_ON); fc(B, E, -G_ON * VBE);
            if (this.estado.sat[k]) { g(C, E, G_ON); fc(C, E, -G_ON * VCE_SAT); } else {
              vccs(C, E, B, E, p.valor * G_ON);
              fc(C, E, -p.valor * G_ON * VBE);
            }
          } else { g(B, E, G_OFF); g(C, E, G_OFF); }
          liga(B, E); liga(C, E);
          break;
        }
      }
    });
    // Ilhas sem terra: prende um nó (de preferência o − de uma fonte) ao terra.
    const comTerra = new Set<number>();
    for (let i = 0; i < this.n; i++) if (conectar.terra(i)) comTerra.add(conectar.raiz(i));
    const presa = new Set<number>(comTerra);
    const candidatos = [
      ...this.c.pecas.flatMap((p) => (p.tipo === 'V' || p.tipo === 'F' ? [this.nos(p)[1]!] : [])),
      ...Array.from({ length: this.n }, (_, i) => i),
    ];
    for (const i of candidatos) {
      if (i < 0) continue;
      const r = conectar.raiz(i);
      if (presa.has(r)) continue;
      presa.add(r);
      A[i]![i]! += 1;
    }
    return resolverSistema(A, z);
  }

  /** Resolve com os estados não lineares até ficarem coerentes. */
  private resolver(dt: number, t: number): number[] {
    let x: number[] = [];
    for (let it = 0; it < 80; it++) {
      x = this.resolverLinear(dt, t);
      const v = (i: number) => (i >= 0 ? x[i]! : 0);
      let mudou = false;
      this.c.pecas.forEach((p, k) => {
        const [a = -1, b = -1, w = -1] = this.nos(p);
        if (p.tipo === 'D') {
          const vf = MODELOS_DIODO[p.modelo]!.vf;
          const vd = v(a) - v(b);
          const novo = this.estado.liga[k] ? G_ON * (vd - vf) > -1e-12 : vd > vf + 1e-9;
          if (novo !== this.estado.liga[k]) { this.estado.liga[k] = novo; mudou = true; }
        } else if (p.tipo === 'Q') {
          const [B, C, E] = [a, b, w];
          const vbe = v(B) - v(E), vce = v(C) - v(E);
          if (!this.estado.liga[k]) {
            if (vbe > VBE + 1e-9) { this.estado.liga[k] = true; this.estado.sat[k] = false; mudou = true; }
            return;
          }
          const ib = G_ON * (vbe - VBE);
          if (ib < -1e-12) { this.estado.liga[k] = false; mudou = true; return; }
          if (!this.estado.sat[k] && vce < VCE_SAT - 1e-9) { this.estado.sat[k] = true; mudou = true; }
          else if (this.estado.sat[k] && G_ON * (vce - VCE_SAT) > p.valor * ib + 1e-12) { this.estado.sat[k] = false; mudou = true; }
        }
      });
      if (!mudou) return x;
    }
    return x;
  }

  private solucao(x: number[], dt: number, t: number): Solucao {
    const v = (i: number) => (i >= 0 ? x[i]! : 0);
    const tensoes = new Map(this.pontos.map((k) => [k, v(this.no.get(k)!)]));
    const avisos: string[] = [];
    const medidas = this.c.pecas.map((p, k): Medida => {
      const [a = -1, b = -1, w = -1] = this.nos(p);
      const vab = v(a) - v(b);
      const passivo = (i: number): Medida => ({ v: vab, i, p: vab * i });
      switch (p.tipo) {
        case 'W': return passivo(G_FIO * vab);
        case 'R': return passivo(vab / p.valor);
        case 'S': return passivo(p.fechada ? G_FIO * vab : 0);
        case 'P': {
          const i1 = (v(a) - v(w)) / Math.max(p.valor * p.posicao, 0.01);
          const i2 = (v(w) - v(b)) / Math.max(p.valor * (1 - p.posicao), 0.01);
          return { v: vab, i: i1, p: (v(a) - v(w)) * i1 + (v(w) - v(b)) * i2 };
        }
        case 'V': case 'F': {
          const i = -x[this.fonte.get(k)!]!;
          if (Math.abs(i) > I_CURTO) avisos.push(`Curto-circuito na fonte ${p.nome}: ${Math.abs(i) >= 1000 ? 'milhares de' : Math.round(Math.abs(i))} ampères.`);
          return { v: vab, i, p: vab * i };
        }
        case 'C': return passivo(dt > 0 ? (p.valor / dt) * (vab - this.estado.mem[k]!) : 0);
        case 'L': return passivo(dt > 0 ? this.estado.mem[k]! + (dt / p.valor) * vab : G_FIO * vab);
        case 'D': {
          const vf = MODELOS_DIODO[p.modelo]!.vf;
          const i = this.estado.liga[k] ? G_ON * (vab - vf) : G_OFF * vab;
          if (ehLed(p) && i > LED_MAX * 1.05) avisos.push(`${p.nome} com ${formatarMa(i)}: acima de ${LED_MAX * 1000} mA, o LED queimaria.`);
          if (ehLed(p) && vab < -5) avisos.push(`${p.nome} ao contrário com ${(-vab).toFixed(1)} V: LEDs aguentam uns 5 V invertidos.`);
          return { v: vab, i, p: vab * i, estado: this.estado.liga[k] ? 'conduz' : 'corta' };
        }
        case 'Q': {
          const [B, C, E] = [a, b, w];
          const vbe = v(B) - v(E), vce = v(C) - v(E);
          const liga = this.estado.liga[k]!;
          const ib = liga ? G_ON * (vbe - VBE) : G_OFF * vbe;
          const ic = !liga ? G_OFF * vce : this.estado.sat[k] ? G_ON * (vce - VCE_SAT) : p.valor * ib;
          return { v: vce, i: ic, p: vce * ic + vbe * ib, vbe, ib, estado: !liga ? 'corte' : this.estado.sat[k] ? 'saturado' : 'ativo' };
        }
        default: return { v: 0, i: 0, p: 0 };
      }
    });
    return { t, tensoes, medidas, avisos };
  }

  /**
   * Continua de outra simulação do mesmo circuito com outros valores (chave virada, cursor movido, resistor trocado):
   * os capacitores mantêm a carga e o tempo continua. Só quando as peças são as mesmas, nos mesmos lugares.
   */
  herdar(outra: Simulacao): boolean {
    const a = outra.c.pecas, b = this.c.pecas;
    if (a.length !== b.length || a.some((p, k) => p.tipo !== b[k]!.tipo || chave(p.a) !== chave(b[k]!.a) || chave(p.b) !== chave(b[k]!.b))) return false;
    this.estado = { mem: [...outra.estado.mem], liga: [...outra.estado.liga], sat: [...outra.estado.sat] };
    this.t = outra.t;
    return true;
  }

  /** Regime permanente (capacitores abertos, indutores em curto). Não muda o tempo. */
  dc(): Solucao {
    const x = this.resolver(0, this.t);
    return (this.ultima = this.solucao(x, 0, this.t));
  }

  /** Avança dt segundos (Euler implícito) e guarda o estado dos capacitores e indutores. */
  passo(dt: number): Solucao {
    const t = this.t + dt;
    const x = this.resolver(dt, t);
    const s = this.solucao(x, dt, t);
    this.c.pecas.forEach((p, k) => {
      if (p.tipo === 'C') this.estado.mem[k] = s.medidas[k]!.v;
      else if (p.tipo === 'L') this.estado.mem[k] = s.medidas[k]!.i;
    });
    this.t = t;
    return (this.ultima = s);
  }

  /** O instante 0: os capacitores com a tensão inicial (como fontes) e os indutores com a corrente inicial. */
  inicio(): Solucao {
    // Um passo minúsculo: o capacitor quase não muda e as correntes do instante 0 aparecem.
    const s = this.passo(1e-9);
    this.t = 0;
    s.t = 0;
    return s;
  }
}

const formatarMa = (i: number) => `${(i * 1000).toFixed(1).replace('.', ',')} mA`;

/** União-busca dos nós (o −1, terra, é o nó n). */
class Uniao {
  private pai: number[];
  private readonly n: number;
  constructor(n: number) { this.n = n; this.pai = Array.from({ length: n + 1 }, (_, i) => i); }
  private idx(i: number) { return i < 0 ? this.n : i; }
  raiz(i: number): number {
    let r = this.idx(i);
    while (this.pai[r] !== r) r = this.pai[r] = this.pai[this.pai[r]!]!;
    return r;
  }
  unir(i: number, j: number) { this.pai[this.raiz(i)] = this.raiz(j); }
  terra(i: number) { return this.raiz(i) === this.raiz(-1); }
}

/** Eliminação de Gauss com pivotamento parcial. */
export function resolverSistema(A: Float64Array[], z: Float64Array): number[] {
  const N = z.length;
  const M = A.map((l) => Float64Array.from(l));
  const y = Float64Array.from(z);
  for (let c = 0; c < N; c++) {
    let p = c;
    for (let l = c + 1; l < N; l++) if (Math.abs(M[l]![c]!) > Math.abs(M[p]![c]!)) p = l;
    if (Math.abs(M[p]![c]!) < 1e-18) {
      throw new ErroSimulacao('o circuito não tem solução: há fontes de tensão em paralelo ou ligadas em laço só por fios.');
    }
    [M[c], M[p]] = [M[p]!, M[c]!];
    [y[c], y[p]] = [y[p]!, y[c]!];
    for (let l = c + 1; l < N; l++) {
      const f = M[l]![c]! / M[c]![c]!;
      if (f === 0) continue;
      for (let k = c; k < N; k++) M[l]![k]! -= f * M[c]![k]!;
      y[l]! -= f * y[c]!;
    }
  }
  const x = new Array<number>(N).fill(0);
  for (let l = N - 1; l >= 0; l--) {
    let s = y[l]!;
    for (let k = l + 1; k < N; k++) s -= M[l]![k]! * x[k]!;
    x[l] = s / M[l]![l]!;
  }
  return x;
}

/** Regime permanente de um circuito. */
export function resolverDC(c: Circuito): Solucao {
  return new Simulacao(c).dc();
}

/** Passo de tempo para simular até `t`: fino o bastante para a constante de tempo e para as ondas quadradas. */
export function passoPara(c: Circuito, t: number): number {
  let dt = t / 2000;
  for (const p of c.pecas) if (p.tipo === 'F') dt = Math.min(dt, 1 / p.freq / 200);
  return dt;
}

/** Simula do instante 0 até `t` e devolve a solução nesse instante. */
export function simularAte(c: Circuito, t: number): Solucao {
  const s = new Simulacao(c);
  if (t <= 0) return s.inicio();
  const dt = passoPara(c, t);
  const passos = Math.max(1, Math.round(t / dt));
  let r = s.passo(t / passos);
  for (let k = 1; k < passos; k++) r = s.passo(t / passos);
  return r;
}
