// A placa na tela: o Arduino Uno e os componentes ligados (src/arduino/componentes.ts), desenhados com os elementos
// da Wokwi (@wokwi/elements, MIT). O estado vem do instante (ao vivo ou reproduzido); botões, potenciômetros e sensores
// mandam as entradas para a placa. Cada componente tem um controle nativo (botão, faixa) para teclado e leitor de tela.
import { createElement, useLayoutEffect, useRef } from 'react';
import '@wokwi/elements/dist/esm/arduino-uno-element.js';
import '@wokwi/elements/dist/esm/led-element.js';
import '@wokwi/elements/dist/esm/rgb-led-element.js';
import '@wokwi/elements/dist/esm/pushbutton-element.js';
import '@wokwi/elements/dist/esm/potentiometer-element.js';
import '@wokwi/elements/dist/esm/photoresistor-sensor-element.js';
import '@wokwi/elements/dist/esm/ntc-temperature-sensor-element.js';
import '@wokwi/elements/dist/esm/buzzer-element.js';
import '@wokwi/elements/dist/esm/servo-element.js';
import '@wokwi/elements/dist/esm/lcd1602-element.js';
import '@wokwi/elements/dist/esm/7segment-element.js';
import '@wokwi/elements/dist/esm/hc-sr04-element.js';
import { nomeDoPino } from './placa';
import { TIPOS_COMPONENTE, luzParaAnalogico, temperaturaParaAnalogico, type Componente } from './componentes';
import type { Instantaneo } from './estado';

/** Um elemento da Wokwi com as propriedades atribuídas direto no objeto (são propriedades do Lit, não atributos). */
function Wokwi({ tag, props, aoEvento }: { tag: string; props: Record<string, unknown>; aoEvento?: Record<string, (e: Event) => void> }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => { if (ref.current) Object.assign(ref.current, props); });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !aoEvento) return;
    const lista = Object.entries(aoEvento);
    for (const [n, f] of lista) el.addEventListener(n, f);
    return () => { for (const [n, f] of lista) el.removeEventListener(n, f); };
  });
  return createElement(tag, { ref, 'aria-hidden': true });
}

const COR_LED: Record<string, string> = { vermelho: 'red', verde: 'green', amarelo: 'yellow', azul: 'blue', branco: 'white', laranja: 'orange' };

export interface PropsPlaca {
  componentes: Componente[];
  estado: Instantaneo;
  /** Valores das entradas da tela (A0 = 512, distancia = 100, temperatura:A1 = 25 °C, luz:A2 = 50 %). */
  entradas: Record<string, number | string>;
  aoMudarEntrada: (alvo: string, valor: number) => void;
  aoBotao: (pino: number, apertado: boolean) => void;
  /** Sem o modo ao vivo as entradas só valem a partir do próximo "Rodar". */
  ativo: boolean;
}

const nivelDe = (e: Instantaneo, p: number) => e.pwm[p] ?? (e.niveis[p] ? 255 : 0);

export function PlacaArduino({ componentes, estado, entradas, aoMudarEntrada, aoBotao, ativo }: PropsPlaca) {
  return (
    <div className="ard-placa">
      <figure className="ard-cartao ard-uno">
        <Wokwi tag="wokwi-arduino-uno" props={{ led13: !!estado.niveis[13] || (estado.pwm[13] ?? 0) > 0, ledPower: true, ledTX: false }} />
        <figcaption>Arduino Uno <span className="muted">· {formatarTempo(estado.ms)}</span></figcaption>
      </figure>
      {componentes.map((c) => (
        <figure key={c.id} className="ard-cartao">
          <ComponenteNaTela c={c} estado={estado} entradas={entradas} aoMudarEntrada={aoMudarEntrada} aoBotao={aoBotao} ativo={ativo} />
          <figcaption>{TIPOS_COMPONENTE[c.tipo].nome} <span className="mono muted">{pinosDe(c)}</span></figcaption>
        </figure>
      ))}
    </div>
  );
}

function pinosDe(c: Componente) {
  const nomes = TIPOS_COMPONENTE[c.tipo].pinos;
  return nomes.length === 1 ? nomeDoPino(c.pinos[0]!) : c.pinos.map((p, i) => `${nomes[i]}=${nomeDoPino(p)}`).join(' ');
}

function formatarTempo(ms: number) {
  return ms < 10_000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.floor(ms / 1000)} s`;
}

type PropsComponente = Omit<PropsPlaca, 'componentes'> & { c: Componente };

function ComponenteNaTela({ c, estado, entradas, aoMudarEntrada, aoBotao, ativo }: PropsComponente) {
  const p = c.pinos[0]!;
  switch (c.tipo) {
    case 'led': {
      const v = nivelDe(estado, p);
      return (
        <>
          <Wokwi tag="wokwi-led" props={{ value: v > 0, brightness: v / 255, color: COR_LED[c.cor ?? 'vermelho'] }} />
          <span className="sr-only">{v === 0 ? 'apagado' : v === 255 ? 'aceso' : `brilho ${Math.round((v / 255) * 100)}%`}</span>
        </>
      );
    }
    case 'rgb': {
      const [r, g, b] = c.pinos.map((x) => nivelDe(estado, x) / 255);
      return <Wokwi tag="wokwi-rgb-led" props={{ ledRed: r, ledGreen: g, ledBlue: b }} />;
    }
    case 'botao': return <Botao pino={p} aoBotao={aoBotao} ativo={ativo} />;
    case 'pot':
      return <Faixa rotulo="Posição" alvo={nomeDoPino(p)} min={0} max={1023} valor={Number(entradas[nomeDoPino(p)] ?? 512)} unidade=""
        aoMudar={(v) => aoMudarEntrada(nomeDoPino(p), v)} ativo={ativo}>
        {(v) => <Wokwi tag="wokwi-potentiometer" props={{ value: v, min: 0, max: 1023 }} />}
      </Faixa>;
    case 'ldr': {
      const chave = `luz:${nomeDoPino(p)}`;
      return <Faixa rotulo="Luz" alvo={chave} min={0} max={100} valor={Number(entradas[chave] ?? 50)} unidade="%"
        aoMudar={(v) => aoMudarEntrada(chave, v)} ativo={ativo}>
        {(v) => <Wokwi tag="wokwi-photoresistor-sensor" props={{ ledPower: true, ledDO: v > 50 }} />}
      </Faixa>;
    }
    case 'temperatura': {
      const chave = `temperatura:${nomeDoPino(p)}`;
      return <Faixa rotulo="Temperatura" alvo={chave} min={0} max={100} valor={Number(entradas[chave] ?? 25)} unidade=" °C"
        aoMudar={(v) => aoMudarEntrada(chave, v)} ativo={ativo}>
        {() => <Wokwi tag="wokwi-ntc-temperature-sensor" props={{}} />}
      </Faixa>;
    }
    case 'ultrassom':
      return <Faixa rotulo="Distância" alvo="distancia" min={2} max={400} valor={Number(entradas.distancia ?? 100)} unidade=" cm"
        aoMudar={(v) => aoMudarEntrada('distancia', v)} ativo={ativo}>
        {() => <Wokwi tag="wokwi-hc-sr04" props={{}} />}
      </Faixa>;
    case 'buzzer': {
      const f = estado.tons[p] ?? 0;
      return <><Wokwi tag="wokwi-buzzer" props={{ hasSignal: f > 0 }} /><span className="ard-valor">{f ? `${f} Hz` : 'em silêncio'}</span></>;
    }
    case 'servo': {
      const a = estado.servos[p] ?? 90;
      return <><Wokwi tag="wokwi-servo" props={{ angle: a }} /><span className="ard-valor">{a}°</span></>;
    }
    case 'lcd': {
      const linhas = estado.lcd ?? ['', ''];
      const texto = linhas.map((l) => l.padEnd(16).slice(0, 16)).join('');
      return <><Wokwi tag="wokwi-lcd1602" props={{ text: texto, backlight: estado.lcd !== null, pins: 'full' }} />
        <span className="sr-only">{linhas.join(' / ')}</span></>;
    }
    case 'seg7': {
      const valores = [...c.pinos.map((x) => (estado.niveis[x] ? 1 : 0)), 0];
      return <><Wokwi tag="wokwi-7segment" props={{ values: valores, digits: 1, color: 'red' }} />
        <span className="sr-only">segmentos acesos: {'abcdefg'.split('').filter((_, i) => valores[i]).join(', ') || 'nenhum'}</span></>;
    }
    case 'motor': return <Motor en={nivelDe(estado, c.pinos[0]!)} in1={!!estado.niveis[c.pinos[1]!]} in2={!!estado.niveis[c.pinos[2]!]} />;
  }
}

function Botao({ pino, aoBotao, ativo }: { pino: number; aoBotao: (p: number, a: boolean) => void; ativo: boolean }) {
  const solta = () => aoBotao(pino, false);
  return (
    <button type="button" className="ard-botao" disabled={!ativo} aria-label={`Botão do pino ${nomeDoPino(pino)} (segure para apertar)`}
      title={ativo ? 'Segure para apertar' : 'Rode o programa ao vivo para apertar'}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aoBotao(pino, true); }}
      onPointerUp={solta} onPointerCancel={solta}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); aoBotao(pino, true); } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') solta(); }}>
      <Wokwi tag="wokwi-pushbutton" props={{ color: 'red' }} />
    </button>
  );
}

function Faixa({ rotulo, alvo, min, max, valor, unidade, aoMudar, ativo, children }: {
  rotulo: string; alvo: string; min: number; max: number; valor: number; unidade: string; aoMudar: (v: number) => void; ativo: boolean;
  children: (v: number) => React.ReactNode;
}) {
  return (
    <div className="ard-faixa">
      {children(valor)}
      <label>
        <span>{rotulo}: <b className="mono">{valor}{unidade}</b></span>
        <input type="range" min={min} max={max} value={valor} data-alvo={alvo} onChange={(e) => aoMudar(Number(e.target.value))}
          title={ativo ? undefined : 'Vale a partir do próximo "Rodar"'} />
      </label>
    </div>
  );
}

/** Motor DC com ponte H (não há elemento da Wokwi): EN = velocidade (PWM), IN1/IN2 = sentido. */
function Motor({ en, in1, in2 }: { en: number; in1: boolean; in2: boolean }) {
  const sentido = in1 === in2 || en === 0 ? 0 : in1 ? 1 : -1;
  const pct = Math.round((en / 255) * 100);
  const texto = sentido === 0 ? (in1 && in2 && en ? 'freado' : 'parado') : `${sentido > 0 ? 'horário' : 'anti-horário'}, ${pct}%`;
  const dur = sentido ? `${(2.2 - 1.9 * (en / 255)).toFixed(2)}s` : '0s';
  return (
    <>
      <svg viewBox="0 0 80 80" width="80" height="80" className="ard-motor" aria-hidden>
        <circle cx="40" cy="40" r="30" className="ard-motor-corpo" />
        <g className="ard-motor-helice" style={{ animationDuration: dur, animationDirection: sentido < 0 ? 'reverse' : 'normal', animationPlayState: sentido ? 'running' : 'paused' }}>
          <path d="M40 40 L40 14 A8 8 0 0 1 48 22 Z M40 40 L62 53 A8 8 0 0 1 51 58 Z M40 40 L18 53 A8 8 0 0 1 21 43 Z" />
        </g>
        <circle cx="40" cy="40" r="4" className="ard-motor-eixo" />
      </svg>
      <span className="ard-valor">{texto}</span>
    </>
  );
}

/** As entradas da tela viram valores da placa (sensores convertidos para a leitura do analogRead). */
export function entradasParaPlaca(entradas: Record<string, number | string>): Record<string, number | string> {
  const r: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(entradas)) {
    const [tipo, pino] = k.split(':');
    if (tipo === 'temperatura' && pino) r[pino] = temperaturaParaAnalogico(Number(v));
    else if (tipo === 'luz' && pino) r[pino] = luzParaAnalogico(Number(v));
    else r[k] = v;
  }
  return r;
}
