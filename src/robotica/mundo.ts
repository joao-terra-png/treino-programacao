// O mundo do robô (Fase 17): tração diferencial, sensores e objetivos, sem DOM (roda no worker do clang, no validador,
// nos testes e no bloco de PID, que o comanda direto em TypeScript). Física de propósito simples: cada roda segue o
// comando com um atraso de primeira ordem, há uma zona morta (o atrito que segura o robô com PWM baixo), batida não
// desliza (o robô fica parado e as rodas patinam, então os encoders continuam contando) e o ruído é sorteado com uma
// semente fixa, para a correção dar sempre o mesmo resultado.
import { distanciaALinhas, distanciaAoSegmento, normalizarGraus, raio, segmentosSolidos, type Arena, type Objetivo, type Ponto } from './arena.ts';

/** Medidas do robô (as mesmas do Robo.h). */
export const ROBO = {
  raio: 8, // cm, o corpo é um círculo
  bitola: 12, // distância entre as rodas
  roda: 6.5, // diâmetro
  bordasPorVolta: 40, // encoder de 20 furos lido em CHANGE
  vmax: 40, // cm/s com PWM 255
  zonaMorta: 0.12, // abaixo disso o motor não vence o atrito
  tau: 0.15, // s, atraso das rodas
  tauFreio: 0.02,
  sensorFrente: 6, // os 5 sensores de linha ficam 6 cm à frente do centro
  sensorPasso: 1.6, // e 1,6 cm um do outro (A0 na esquerda)
};
export const CM_POR_BORDA = (Math.PI * ROBO.roda) / ROBO.bordasPorVolta;

const PASSO = 0.001; // s
const QUADRO = 0.02; // um quadro do replay a cada 20 ms
const BRANCO = 100, PRETO = 900;

export interface Quadro {
  t: number; x: number; y: number; ang: number;
  /** Leituras dos sensores de linha (A0–A4), da distância (cm) e do para-choque. */
  linha: number[]; dist: number; bateu: boolean;
  /** Comandos dos motores (−255 a 255) e as bordas dos encoders. */
  me: number; md: number; ee: number; ed: number;
}

export interface ResultadoObjetivo { objetivo: Objetivo; ok: boolean; detalhe: string; t: number | null }

export interface Rastro {
  quadros: Quadro[];
  batidas: { t: number; x: number; y: number }[];
  coletas: { t: number; i: number }[];
  chegada: number | null;
  objetivos: ResultadoObjetivo[];
  duracao: number;
  /** Fração do caminho em cima da linha (0–100), se há linha. */
  naLinha: number | null;
}

/** Gerador com semente (mulberry32): o mesmo ruído a cada execução. */
function sorteador(semente: number) {
  let s = semente >>> 0;
  const u = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(u() || 1e-12)) * Math.cos(2 * Math.PI * u()); // normal(0, 1)
}

/** Posição da linha embaixo dos sensores, de −2 (toda na esquerda) a 2 (toda na direita); null se nenhum vê preto. */
export function posicaoDaLinha(valores: number[]): number | null {
  let soma = 0, peso = 0;
  valores.forEach((v, i) => { const w = Math.max(0, v - 200); soma += w * (i - 2); peso += w; });
  return peso < 150 ? null : soma / peso;
}

export class Mundo {
  readonly arena: Arena;
  x: number; y: number; ang: number; // ang em rad
  t = 0;
  ve = 0; vd = 0; // velocidade de cada roda (cm/s)
  me = 0; md = 0; // último comando (−255 a 255)
  bordasE = 0; bordasD = 0;
  private distE = 0; private distD = 0;
  tocando = false;
  private contato: Ponto | null = null;
  coletados: boolean[];
  batidas: { t: number; x: number; y: number }[] = [];
  coletas: { t: number; i: number }[] = [];
  chegada: number | null = null;
  private caminho = 0; private caminhoNaLinha = 0;
  private paradoDesde: number | null = null;
  private readonly solidos: [Ponto, Ponto][];
  private readonly ruido: () => number;
  quadros: Quadro[] = [];
  private proximoQuadro = 0;
  /** Última leitura dos sensores (o para-choque e a distância são lidos aqui pelo adaptador da placa). */
  linha: number[] = [BRANCO, BRANCO, BRANCO, BRANCO, BRANCO];
  dist = 400;

  constructor(arena: Arena, semente = 1) {
    this.arena = arena;
    this.x = arena.inicio.x; this.y = arena.inicio.y; this.ang = (arena.inicio.ang * Math.PI) / 180;
    this.coletados = arena.objetos.map(() => false);
    this.solidos = segmentosSolidos(arena);
    this.ruido = sorteador(semente);
    this.lerSensores();
    this.gravarQuadro();
  }

  get bateu() { return this.tocando && this.contato !== null && (this.contato.x - this.x) * Math.cos(this.ang) + (this.contato.y - this.y) * Math.sin(this.ang) > 0; }

  private comRuido(v: number, escala: number) { return this.arena.ruido ? v + this.ruido() * this.arena.ruido * escala : v; }

  private lerSensores() {
    const c = Math.cos(this.ang), s = Math.sin(this.ang);
    this.linha = [0, 1, 2, 3, 4].map((i) => {
      const lado = (2 - i) * ROBO.sensorPasso; // A0 fica na esquerda (+y do robô)
      const p = { x: this.x + c * ROBO.sensorFrente - s * lado, y: this.y + s * ROBO.sensorFrente + c * lado };
      const d = distanciaALinhas(p, this.arena.linhas);
      // A fita tem 2 cm; o sensor enxerga uma mancha, então a leitura cai aos poucos perto da borda.
      const f = Math.max(0, Math.min(1, (1.8 - d) / 1.2));
      return Math.round(Math.max(0, Math.min(1023, this.comRuido(BRANCO + (PRETO - BRANCO) * f, 1023))));
    });
  }

  /** Ultrassom na frente do corpo: o menor de três raios (o feixe abre uns 20°). Mais de 400 cm = fora do alcance. */
  medirDistancia(): number {
    const f = { x: this.x + Math.cos(this.ang) * ROBO.raio, y: this.y + Math.sin(this.ang) * ROBO.raio };
    const d = Math.min(...[-0.17, 0, 0.17].map((da) => raio(f, this.ang + da, this.solidos)));
    this.dist = d > 400 ? 500 : Math.max(2, this.comRuido(d, 100));
    return this.dist;
  }

  private distanciaAosSolidos(x: number, y: number): { d: number; p: Ponto | null } {
    let melhor = Infinity, p: Ponto | null = null;
    for (const [a, b] of this.solidos) {
      const d = distanciaAoSegmento({ x, y }, a, b);
      if (d < melhor) {
        melhor = d;
        const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
        const k = l2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2)) : 0;
        p = { x: a.x + k * dx, y: a.y + k * dy };
      }
    }
    return { d: melhor, p };
  }

  /** Avança `dt` segundos com os comandos dos motores (−255 a 255; 0 freia). */
  avancar(dt: number, me: number, md: number) {
    this.me = Math.max(-255, Math.min(255, me));
    this.md = Math.max(-255, Math.min(255, md));
    const fim = this.t + dt - 1e-9;
    while (this.t < fim) this.passo();
  }

  private alvo(cmd: number) {
    const u = Math.abs(cmd) / 255;
    return u <= ROBO.zonaMorta ? 0 : Math.sign(cmd) * ((u - ROBO.zonaMorta) / (1 - ROBO.zonaMorta)) * ROBO.vmax;
  }

  private passo() {
    const dt = PASSO;
    for (const lado of ['e', 'd'] as const) {
      const cmd = lado === 'e' ? this.me : this.md;
      const alvo = this.alvo(cmd);
      // Acelerar demora; frear (ou desacelerar) é rápido, o atrito ajuda.
      const v = lado === 'e' ? this.ve : this.vd;
      const tau = Math.abs(alvo) < Math.abs(v) || Math.sign(alvo) !== Math.sign(v) ? ROBO.tauFreio : ROBO.tau;
      if (lado === 'e') this.ve += (alvo - v) * Math.min(1, dt / tau);
      else this.vd += (alvo - v) * Math.min(1, dt / tau);
    }
    // Encoders: as rodas giram mesmo quando o robô está preso na parede.
    this.distE += Math.abs(this.ve) * dt; this.distD += Math.abs(this.vd) * dt;
    this.bordasE = Math.floor(this.distE / CM_POR_BORDA); this.bordasD = Math.floor(this.distD / CM_POR_BORDA);

    const v = (this.ve + this.vd) / 2, w = (this.vd - this.ve) / ROBO.bitola;
    const ang = this.ang + w * dt;
    const nx = this.x + v * Math.cos(ang) * dt, ny = this.y + v * Math.sin(ang) * dt;
    const antes = this.tocando;
    const novo = this.distanciaAosSolidos(nx, ny);
    this.ang = ang;
    if (novo.d < ROBO.raio) {
      this.tocando = true;
      this.contato = novo.p;
    } else {
      const andou = Math.hypot(nx - this.x, ny - this.y);
      this.caminho += andou;
      if (this.arena.linhas.length && distanciaALinhas({ x: nx, y: ny }, this.arena.linhas) < 4) this.caminhoNaLinha += andou;
      this.x = nx; this.y = ny;
      this.tocando = novo.d < ROBO.raio + 0.15;
      this.contato = this.tocando ? novo.p : null;
    }
    if (this.tocando && !antes) this.batidas.push({ t: this.t, x: this.contato!.x, y: this.contato!.y });
    this.t += dt;

    this.arena.objetos.forEach((o, i) => {
      if (!this.coletados[i] && Math.hypot(o.x - this.x, o.y - this.y) < ROBO.raio + 2) { this.coletados[i] = true; this.coletas.push({ t: this.t, i }); }
    });
    const ch = this.arena.chegada;
    if (ch && this.chegada === null && Math.hypot(ch.x - this.x, ch.y - this.y) < ch.r) this.chegada = this.t;
    const parado = Math.abs(v) < 0.5 && Math.abs(w) < 0.05;
    this.paradoDesde = parado ? this.paradoDesde ?? this.t : null;

    this.lerSensores();
    if (this.t + 1e-9 >= this.proximoQuadro) this.gravarQuadro();
  }

  private gravarQuadro() {
    this.quadros.push({
      t: Math.round(this.t * 1000) / 1000, x: this.x, y: this.y, ang: this.ang, linha: [...this.linha], dist: this.medirDistancia(), bateu: this.bateu,
      me: this.me, md: this.md, ee: this.bordasE, ed: this.bordasD,
    });
    this.proximoQuadro += QUADRO;
  }

  /** Graus de -180 a 180. */
  get graus() { return normalizarGraus((this.ang * 180) / Math.PI); }

  private estadoOk(o: Objetivo): boolean {
    const vaga = this.arena.vaga;
    if (o.tipo === 'estacionar' && vaga) {
      const dentro = this.x - ROBO.raio * 0.5 >= vaga.x && this.x + ROBO.raio * 0.5 <= vaga.x + vaga.w && this.y - ROBO.raio * 0.5 >= vaga.y && this.y + ROBO.raio * 0.5 <= vaga.y + vaga.h;
      return dentro && Math.abs(normalizarGraus(this.graus - vaga.ang)) <= 15;
    }
    if (o.tipo === 'posicao') return Math.hypot(this.x - o.x, this.y - o.y) <= o.r;
    if (o.tipo === 'angulo') return Math.abs(normalizarGraus(this.graus - o.graus)) <= o.tolerancia;
    return false;
  }

  /** Todos os objetivos que se cumprem num momento (chegar, coletar e os de parar) já foram cumpridos: dá para encerrar. */
  cumpriuTudo(): boolean {
    const metas = this.arena.objetivos.filter((o) => o.tipo !== 'linha' && o.tipo !== 'batidas');
    if (!metas.length) return false;
    const paradoHaMeioSegundo = this.paradoDesde !== null && this.t - this.paradoDesde >= 0.5;
    return metas.every((o) => o.tipo === 'chegar' ? this.chegada !== null
      : o.tipo === 'coletar' ? this.coletados.every(Boolean)
        : paradoHaMeioSegundo && this.estadoOk(o));
  }

  get naLinha(): number | null {
    return this.arena.linhas.length ? (this.caminho > 1 ? (100 * this.caminhoNaLinha) / this.caminho : 0) : null;
  }

  /** O resultado de cada objetivo no fim da execução. */
  resultados(): ResultadoObjetivo[] {
    const a = this.arena;
    const s = (t: number) => `${t.toFixed(1).replace('.', ',')} s`;
    return a.objetivos.map((o): ResultadoObjetivo => {
      switch (o.tipo) {
        case 'chegar': return this.chegada !== null ? { objetivo: o, ok: true, detalhe: `chegou em ${s(this.chegada)}`, t: this.chegada } : { objetivo: o, ok: false, detalhe: 'não chegou', t: null };
        case 'coletar': {
          const n = this.coletados.filter(Boolean).length;
          const ultima = this.coletas.at(-1)?.t ?? null;
          return n === a.objetos.length ? { objetivo: o, ok: true, detalhe: `coletou tudo em ${s(ultima!)}`, t: ultima } : { objetivo: o, ok: false, detalhe: `coletou ${n} de ${a.objetos.length}`, t: ultima };
        }
        case 'linha': {
          const p = this.naLinha ?? 0;
          return { objetivo: o, ok: p >= o.porcento, detalhe: `${Math.round(p)}% do caminho na linha`, t: null };
        }
        case 'batidas': {
          const n = this.batidas.length;
          return { objetivo: o, ok: n <= o.maximo, detalhe: n ? `${n} batida${n === 1 ? '' : 's'} (a primeira em ${s(this.batidas[0]!.t)})` : 'nenhuma batida', t: this.batidas[0]?.t ?? null };
        }
        default: {
          const ok = this.estadoOk(o);
          const parou = this.paradoDesde !== null;
          const onde = `parou em (${Math.round(this.x)}, ${Math.round(this.y)}) virado para ${Math.round(this.graus)}°`;
          return { objetivo: o, ok: ok && parou, detalhe: parou ? (ok ? onde : `${onde}, fora do pedido`) : `ainda andava no fim (${s(this.t)})`, t: null };
        }
      }
    });
  }

  rastro(): Rastro {
    if (this.quadros.at(-1)?.t !== Math.round(this.t * 1000) / 1000) this.gravarQuadro();
    return { quadros: this.quadros, batidas: this.batidas, coletas: this.coletas, chegada: this.chegada, objetivos: this.resultados(), duracao: this.t, naLinha: this.naLinha };
  }
}
