// O que os componentes da tela mostram num instante: tirado da placa ao vivo ou refeito a partir dos eventos
// (reprodução do modo rápido e navegadores sem JSPI).
import { PINOS, type Evento, type Placa } from './placa.ts';

export interface Instantaneo {
  ms: number;
  /** Nível de cada pino (0/1) e o PWM (0–255, null = digital). */
  niveis: number[];
  pwm: (number | null)[];
  analogico: number[];
  servos: Record<number, number>;
  tons: Record<number, number>;
  lcd: string[] | null;
  distancia: number | null;
}

export function instantaneoVazio(): Instantaneo {
  return {
    ms: 0, niveis: Array(PINOS).fill(0), pwm: Array(PINOS).fill(null), analogico: Array(PINOS).fill(512),
    servos: {}, tons: {}, lcd: null, distancia: null,
  };
}

export function instantaneoDaPlaca(p: Placa): Instantaneo {
  return {
    ms: p.ms,
    niveis: p.pinos.map((_, i) => p.lerNivel(i)),
    pwm: p.pinos.map((x) => (x.modo === 1 ? x.pwm : null)),
    analogico: p.pinos.map((x) => x.analogico),
    servos: Object.fromEntries(p.servos),
    tons: Object.fromEntries(p.tons),
    lcd: p.lcd.usado ? (p.lcd.ligado ? [...p.lcd.linhas] : ['', '']) : null,
    distancia: p.distancia,
  };
}

/** Aplica os eventos até o instante `ms` (a lista vem em ordem de tempo). */
export function instantaneoNoTempo(eventos: Evento[], ms: number): Instantaneo {
  const s = instantaneoVazio();
  s.ms = ms;
  for (const e of eventos) {
    if (e.t > ms) break;
    if (e.tipo === 'pino') { s.niveis[e.pino] = e.v; s.pwm[e.pino] = null; }
    else if (e.tipo === 'pwm') { s.pwm[e.pino] = e.v; s.niveis[e.pino] = e.v >= 128 ? 1 : 0; }
    else if (e.tipo === 'analogico') s.analogico[e.pino] = e.v;
    else if (e.tipo === 'servo') s.servos[e.pino] = e.v;
    else if (e.tipo === 'tom') s.tons[e.pino] = e.v;
    else if (e.tipo === 'lcd') s.lcd = e.v ? e.v.split('\n') : ['', ''];
    else if (e.tipo === 'distancia') s.distancia = e.v;
  }
  return s;
}

/** A saída serial escrita até `ms`. */
export function serialAte(eventos: Evento[], ms: number): string {
  let s = '';
  for (const e of eventos) {
    if (e.t > ms) break;
    if (e.tipo === 'serial' && !e.entrada) s += e.v;
  }
  return s;
}
