// A placa simulada do Arduino Uno (Fase 16): o estado dos pinos e dos componentes e os imports do WebAssembly
// que o Arduino.h chama (src/arduino/c/). Sem DOM: roda no worker, no validador e nos testes.
//
// Relógio em microssegundos. Cada chamada da API "custa" um pouco de tempo (um laço que só lê um pino também
// avança o relógio, senão um botão do roteiro nunca chegaria). Modo rápido: o tempo é só simulado e acaba em
// `duracaoMs` (lança FimDaSimulacao). Modo ao vivo: `deveCeder` avisa quando o tempo simulado passou do real
// (vezes a escala) e o Arduino.h chama `ceder`, que espera (JSPI: WebAssembly.Suspending).

export const PINOS = 20; // D0–D13 e A0–A5 (14–19)
export const MODO = { INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2 } as const;

/** Uma mudança observável: nível de um pino, PWM, ângulo de servo, tom, tela do LCD ou entrada do roteiro. */
export type Evento =
  | { t: number; tipo: 'pino'; pino: number; v: number; entrada?: boolean }
  | { t: number; tipo: 'pwm'; pino: number; v: number }
  | { t: number; tipo: 'analogico'; pino: number; v: number }
  | { t: number; tipo: 'servo'; pino: number; v: number }
  | { t: number; tipo: 'tom'; pino: number; v: number }
  | { t: number; tipo: 'lcd'; v: string }
  | { t: number; tipo: 'distancia'; v: number }
  | { t: number; tipo: 'serial'; v: string; entrada?: boolean };

export interface EstadoPino {
  modo: number;
  /** Nível escrito pelo sketch (OUTPUT) — 0 ou 1. */
  nivel: number;
  /** analogWrite (0–255) ou null. */
  pwm: number | null;
  /** Nível imposto de fora (botão, roteiro) ou null (solto). */
  externo: number | null;
  /** Valor do conversor (A0–A5), 0–1023. */
  analogico: number;
}

export interface Lcd { linhas: [string, string]; coluna: number; linha: number; cursor: boolean; pisca: boolean; ligado: boolean; usado: boolean }

export class FimDaSimulacao extends Error {}

/** Custo de cada chamada, em µs (perto do Uno, sem precisão de ciclo). */
const CUSTO = { digital: 4, analogRead: 112, analogWrite: 8, millis: 2, serial: 10, tick: 10, outro: 2 };

const MAX_EVENTOS = 20000;
const MAX_SERIAL = 1 << 20;

export interface OpcoesPlaca {
  /** Modo rápido: até quando simular (ms). */
  duracaoMs?: number;
  /** Modo ao vivo: quantas vezes mais rápido que o tempo real (1 = tempo real). */
  escala?: number;
  aoVivo?: boolean;
  /** Entradas programadas (modo rápido), em ordem de tempo. */
  entradas?: Entrada[];
}

export interface Entrada { t: number; alvo: string; valor: number | string }

export class Placa {
  us = 0;
  pinos: EstadoPino[] = Array.from({ length: PINOS }, () => ({ modo: MODO.INPUT, nivel: 0, pwm: null, externo: null, analogico: 512 }));
  servos = new Map<number, number>();
  tons = new Map<number, number>();
  lcd: Lcd = { linhas: [' '.repeat(16), ' '.repeat(16)], coluna: 0, linha: 0, cursor: false, pisca: false, ligado: true, usado: false };
  /** Distância do HC-SR04 em cm (null = sem sensor). */
  distancia: number | null = null;
  eventos: Evento[] = [];
  serial = '';
  serialEntrada = '';
  eventosCortados = false;
  private interrupcoes = new Map<number, { f: number; modo: number }>();
  private pendentes: number[] = [];
  private fila: Entrada[];
  private memoria: WebAssembly.Memory | null = null;
  private chamar: ((f: number) => void) | null = null;
  private inicioReal = 0;
  private chamadasDesdeCeder = 0;
  pausado = false;
  private aoRetomar: (() => void) | null = null;
  /** O mundo do robô (Fase 17) acompanha o relógio: chamado a cada avanço, antes das interrupções. */
  aoAvancar: ((us: number) => void) | null = null;
  /** Avisado a cada mudança (o worker junta e manda para a tela). */
  aoMudar: (() => void) | null = null;

  readonly opcoes: OpcoesPlaca;

  constructor(opcoes: OpcoesPlaca = {}) {
    this.opcoes = opcoes;
    this.fila = [...(opcoes.entradas ?? [])].sort((a, b) => a.t - b.t);
  }

  get ms() { return this.us / 1000; }

  ligar(inst: WebAssembly.Instance) {
    const e = inst.exports as { memory: WebAssembly.Memory; chamarInterrupcao?: (f: number) => void };
    this.memoria = e.memory;
    this.chamar = e.chamarInterrupcao ?? null;
    this.inicioReal = performance.now();
  }

  // ------------------------------------------------------------ estado

  /** Nível que o sketch lê num pino. */
  lerNivel(p: number): number {
    const x = this.pinos[p];
    if (!x) return 0;
    if (x.modo === MODO.OUTPUT) return x.pwm !== null ? (x.pwm >= 128 ? 1 : 0) : x.nivel;
    if (x.externo !== null) return x.externo;
    return x.modo === MODO.INPUT_PULLUP ? 1 : 0;
  }

  private registrar(e: Evento) {
    if (this.eventos.length >= MAX_EVENTOS) { this.eventosCortados = true; return; }
    this.eventos.push(e);
    this.aoMudar?.();
  }

  /** Muda uma entrada (roteiro ou componente na tela): "D2" = 0, "A0" = 700, "distancia" = 30, "serial" = "42". */
  entrar(alvo: string, valor: number | string) {
    const t = this.ms;
    const fimTom = /^tom-fim:(\d+)$/.exec(alvo);
    if (fimTom) { this.pararTom(Number(fimTom[1])); return; }
    if (alvo === 'serial') {
      const texto = String(valor);
      this.serialEntrada += texto;
      this.registrar({ t, tipo: 'serial', v: texto, entrada: true });
      return;
    }
    if (alvo === 'distancia') { this.distancia = Number(valor); this.registrar({ t, tipo: 'distancia', v: this.distancia }); return; }
    const p = numeroDoPino(alvo);
    if (p === null) return;
    const x = this.pinos[p]!;
    if (/^A\d$/i.test(alvo) && p >= 14) {
      x.analogico = Math.max(0, Math.min(1023, Math.round(Number(valor))));
      this.registrar({ t, tipo: 'analogico', pino: p, v: x.analogico });
      return;
    }
    const antes = this.lerNivel(p);
    x.externo = valor === '' || valor === null ? null : Number(valor) ? 1 : 0;
    const depois = this.lerNivel(p);
    if (antes !== depois) {
      this.registrar({ t, tipo: 'pino', pino: p, v: depois, entrada: true });
      this.borda(p, depois);
    }
  }

  private borda(p: number, depois: number) {
    const int = this.interrupcoes.get(p);
    if (int && (int.modo === 1 || (int.modo === 3 && depois) || ((int.modo === 2 || int.modo === 0) && !depois))) this.pendentes.push(int.f);
  }

  /** Um sensor do robô (Fase 17) mudou o nível de um pino: dispara a interrupção, mas não vira evento (seriam milhares). */
  sensor(p: number, nivel: number | null) {
    const x = this.pinos[p];
    if (!x) return;
    const antes = this.lerNivel(p);
    x.externo = nivel;
    const depois = this.lerNivel(p);
    if (antes !== depois) this.borda(p, depois);
  }

  /** Botão de verdade: apertado liga o pino ao GND com INPUT_PULLUP, ou ao 5 V com INPUT (resistor de pull-down). */
  botao(p: number, apertado: boolean) {
    const pullup = this.pinos[p]?.modo === MODO.INPUT_PULLUP;
    this.entrar(`D${p}`, apertado ? (pullup ? 0 : 1) : '');
  }

  // ------------------------------------------------------------ tempo

  private aplicarFila(ate: number) {
    while (this.fila.length && this.fila[0]!.t * 1000 <= ate) {
      const e = this.fila.shift()!;
      this.us = Math.max(this.us, e.t * 1000);
      this.entrar(e.alvo, e.valor);
      this.atender();
    }
  }

  /** Rotinas de interrupção pendentes rodam aqui, dentro da próxima chamada da API (como entre duas instruções). */
  private atender() {
    if (this.naInterrupcao) return;
    this.naInterrupcao = true;
    try { while (this.pendentes.length && this.chamar) this.chamar(this.pendentes.shift()!); } finally { this.naInterrupcao = false; }
  }
  /** Dentro da rotina de interrupção não se cede a vez: ela é chamada fora do `promising` (o JSPI não suspenderia). */
  private naInterrupcao = false;

  avancar(dus: number) {
    const alvo = this.us + dus;
    this.aplicarFila(alvo);
    this.us = Math.max(this.us, alvo);
    this.aoAvancar?.(this.us);
    this.atender();
    const limite = this.opcoes.duracaoMs;
    if (!this.opcoes.aoVivo && limite !== undefined && this.us > limite * 1000) throw new FimDaSimulacao();
  }

  /** Modo ao vivo: o tempo simulado (dividido pela escala) passou do real, ou faz tempo que não cede a vez. */
  deveCeder(): number {
    if (!this.opcoes.aoVivo || this.naInterrupcao) return 0;
    if (++this.chamadasDesdeCeder > 5000 || this.pausado) return 1;
    const real = performance.now() - this.inicioReal;
    return this.ms / (this.opcoes.escala ?? 1) > real + 4 ? 1 : 0;
  }

  async ceder(): Promise<void> {
    this.chamadasDesdeCeder = 0;
    // Espera o relógio real alcançar o simulado, em fatias curtas (pausa, troca de escala e entradas chegam no meio).
    for (;;) {
      while (this.pausado) await new Promise<void>((r) => { this.aoRetomar = r; });
      const espera = this.ms / (this.opcoes.escala ?? 1) - (performance.now() - this.inicioReal);
      await new Promise((r) => setTimeout(r, Math.max(0, Math.min(espera, 50))));
      if (espera <= 50 && !this.pausado) break;
    }
    this.atender();
  }

  pausar(p: boolean) {
    this.pausado = p;
    if (!p) { this.reancorar(); this.aoRetomar?.(); this.aoRetomar = null; }
  }

  /** Troca de escala (ou volta da pausa) sem pular: o relógio real recomeça de onde o simulado está. */
  reancorar(escala?: number) {
    if (escala) this.opcoes.escala = escala;
    this.inicioReal = performance.now() - this.ms / (this.opcoes.escala ?? 1);
  }

  // ------------------------------------------------------------ imports

  private texto(ptr: number, n: number): string {
    return new TextDecoder().decode(new Uint8Array(this.memoria!.buffer, ptr, n));
  }

  private escreverLcd(s: string) {
    const l = this.lcd;
    l.usado = true;
    for (const c of s) {
      if (l.coluna < 16) {
        const linha = l.linhas[l.linha]!;
        l.linhas[l.linha] = linha.slice(0, l.coluna) + c + linha.slice(l.coluna + 1);
      }
      l.coluna++;
    }
    this.registrarLcd();
  }

  private registrarLcd() {
    const v = this.lcd.ligado ? this.lcd.linhas.join('\n') : '';
    const ultimo = this.eventos.findLast((e) => e.tipo === 'lcd');
    // Várias escritas no mesmo instante viram uma mudança só.
    if (ultimo && ultimo.t === this.ms) { ultimo.v = v; this.aoMudar?.(); return; }
    if (ultimo?.v === v) return;
    this.registrar({ t: this.ms, tipo: 'lcd', v });
  }

  imports(): Record<string, WebAssembly.ImportValue> {
    const ok = (p: number) => p >= 0 && p < PINOS;
    const imp: Record<string, WebAssembly.ImportValue> = {
      pinMode: (p: number, m: number) => {
        if (!ok(p)) return;
        const antes = this.lerNivel(p);
        this.pinos[p]!.modo = m;
        const depois = this.lerNivel(p);
        if (m === MODO.OUTPUT && antes !== depois) this.registrar({ t: this.ms, tipo: 'pino', pino: p, v: depois });
        this.avancar(CUSTO.outro);
      },
      digitalWrite: (p: number, v: number) => {
        if (ok(p)) {
          const x = this.pinos[p]!;
          const antes = this.lerNivel(p);
          x.pwm = null;
          if (x.modo === MODO.OUTPUT) x.nivel = v ? 1 : 0;
          // digitalWrite(HIGH) num pino de entrada liga o pull-up (como no Uno).
          else x.modo = v ? MODO.INPUT_PULLUP : MODO.INPUT;
          const depois = this.lerNivel(p);
          if (antes !== depois && x.modo === MODO.OUTPUT) this.registrar({ t: this.ms, tipo: 'pino', pino: p, v: depois });
        }
        this.avancar(CUSTO.digital);
      },
      digitalRead: (p: number) => { this.avancar(CUSTO.digital); return ok(p) ? this.lerNivel(p) : 0; },
      analogWrite: (p: number, v: number) => {
        if (ok(p)) {
          const x = this.pinos[p]!;
          const duty = Math.max(0, Math.min(255, v));
          // Como no Uno: 0 e 255 viram digitalWrite.
          if (duty === 0 || duty === 255) {
            const eraPwm = x.pwm !== null;
            const antes = this.lerNivel(p);
            x.pwm = null; x.nivel = duty ? 1 : 0;
            if (x.modo === MODO.OUTPUT && (antes !== x.nivel || eraPwm)) this.registrar({ t: this.ms, tipo: 'pino', pino: p, v: x.nivel });
          } else if (x.pwm !== duty) {
            x.pwm = duty;
            if (x.modo === MODO.OUTPUT) this.registrar({ t: this.ms, tipo: 'pwm', pino: p, v: duty });
          }
        }
        this.avancar(CUSTO.analogWrite);
      },
      analogRead: (p: number) => {
        this.avancar(CUSTO.analogRead);
        const q = p < 14 ? p + 14 : p; // analogRead(0) = A0
        return ok(q) ? this.pinos[q]!.analogico : 0;
      },
      delay: (ms: number) => { this.avancar((ms >>> 0) * 1000); },
      delayMicroseconds: (us: number) => { this.avancar(us >>> 0); },
      millis: () => { this.avancar(CUSTO.millis); return Math.floor(this.ms) >>> 0; },
      micros: () => { this.avancar(CUSTO.millis); return Math.floor(this.us) >>> 0; },
      tone: (p: number, f: number, d: number) => {
        if (this.tons.get(p) !== f) { this.tons.set(p, f); this.registrar({ t: this.ms, tipo: 'tom', pino: p, v: f }); }
        if (d > 0) { this.fila.push({ t: this.ms + d, alvo: `tom-fim:${p}`, valor: 0 }); this.fila.sort((a, b) => a.t - b.t); }
        this.avancar(CUSTO.outro);
      },
      noTone: (p: number) => { this.pararTom(p); this.avancar(CUSTO.outro); },
      pulseIn: (p: number, nivel: number, limite: number) => {
        // HC-SR04: o eco dura 58 µs por cm (ida e volta a 343 m/s). Sem sensor, espera o limite e devolve 0.
        void p; void nivel;
        const d = this.distancia;
        if (d === null || d < 2 || d > 400) { this.avancar(limite >>> 0); return 0; }
        const us = Math.round(d * 58);
        this.avancar(500 + us);
        return us;
      },
      attachInterrupt: (i: number, f: number, modo: number) => { const p = i === 0 ? 2 : i === 1 ? 3 : -1; if (p >= 0) this.interrupcoes.set(p, { f, modo }); },
      detachInterrupt: (i: number) => { this.interrupcoes.delete(i === 0 ? 2 : 3); },
      serialWrite: (ptr: number, n: number) => {
        const s = this.texto(ptr, n);
        if (this.serial.length < MAX_SERIAL) {
          this.serial += s;
          this.registrar({ t: this.ms, tipo: 'serial', v: s });
        }
        this.avancar(CUSTO.serial);
      },
      serialAvailable: () => { this.avancar(CUSTO.outro); return new TextEncoder().encode(this.serialEntrada).length; },
      serialRead: () => {
        this.avancar(CUSTO.outro);
        if (!this.serialEntrada) return -1;
        const c = this.serialEntrada.codePointAt(0)!;
        this.serialEntrada = this.serialEntrada.slice(String.fromCodePoint(c).length);
        return c < 128 ? c : 63; // fora do ASCII vira '?'
      },
      serialPeek: () => { this.avancar(CUSTO.outro); const c = this.serialEntrada.codePointAt(0); return c === undefined ? -1 : c < 128 ? c : 63; },
      servo: (p: number, a: number) => {
        if (this.servos.get(p) !== a) { this.servos.set(p, a); this.registrar({ t: this.ms, tipo: 'servo', pino: p, v: a }); }
        this.avancar(CUSTO.outro);
      },
      lcd: (op: number, a: number, b: number) => {
        const l = this.lcd;
        if (op === 1) { l.usado = true; l.linhas = [' '.repeat(16), ' '.repeat(16)]; l.coluna = 0; l.linha = 0; this.registrarLcd(); }
        else if (op === 2) { l.linhas = [' '.repeat(16), ' '.repeat(16)]; l.coluna = 0; l.linha = 0; this.registrarLcd(); }
        else if (op === 3) { l.coluna = Math.max(0, a); l.linha = Math.max(0, Math.min(1, b)); }
        else if (op === 4) l.cursor = !!a;
        else if (op === 5) l.pisca = !!a;
        else if (op === 6) { l.ligado = !!a; this.registrarLcd(); }
        this.avancar(op === 2 ? 1500 : CUSTO.outro);
      },
      lcdTexto: (ptr: number, n: number) => { this.escreverLcd(this.texto(ptr, n)); this.avancar(40 * n); },
      tick: () => { this.avancar(CUSTO.tick); },
      deveCeder: () => this.deveCeder(),
      ceder: () => undefined,
    };
    return imp;
  }

  private pararTom(p: number) {
    if (this.tons.get(p)) { this.tons.set(p, 0); this.registrar({ t: this.ms, tipo: 'tom', pino: p, v: 0 }); }
  }

}

/** "D13", "13", "A0" → índice do pino (A0 = 14). */
export function numeroDoPino(alvo: string): number | null {
  const m = /^(?:D)?(\d{1,2})$/i.exec(alvo.trim());
  if (m) { const n = Number(m[1]); return n < 14 ? n : null; }
  const a = /^A([0-5])$/i.exec(alvo.trim());
  return a ? 14 + Number(a[1]) : null;
}

export function nomeDoPino(p: number): string {
  return p >= 14 ? `A${p - 14}` : `D${p}`;
}
