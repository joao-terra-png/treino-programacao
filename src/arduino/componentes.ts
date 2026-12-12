// Os componentes ligados à placa, em texto (um por linha ou separados por ";"):
//   led D13 vermelho; rgb D9 D10 D11; botao D2; pot A0; ldr A1; temperatura A2; buzzer D8; servo D9
//   lcd D12 D11 D5 D4 D3 D2; seg7 D2 D3 D4 D5 D6 D7 D8; ultrassom D7 D6; motor D5 D6 D7
// Ligação por pino (a especificação pede menu, sem fios desenhados).
import { nomeDoPino, numeroDoPino } from './placa.ts';

export const TIPOS_COMPONENTE = {
  led: { nome: 'LED', pinos: ['pino'] },
  rgb: { nome: 'LED RGB', pinos: ['R', 'G', 'B'] },
  botao: { nome: 'Botão', pinos: ['pino'] },
  pot: { nome: 'Potenciômetro', pinos: ['pino'] },
  ldr: { nome: 'Sensor de luz (LDR)', pinos: ['pino'] },
  temperatura: { nome: 'Sensor de temperatura (LM35)', pinos: ['pino'] },
  buzzer: { nome: 'Buzzer', pinos: ['pino'] },
  servo: { nome: 'Servo', pinos: ['sinal'] },
  lcd: { nome: 'LCD 16x2', pinos: ['RS', 'E', 'D4', 'D5', 'D6', 'D7'] },
  seg7: { nome: 'Display de 7 segmentos', pinos: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
  ultrassom: { nome: 'Sensor ultrassônico (HC-SR04)', pinos: ['Trig', 'Echo'] },
  motor: { nome: 'Motor DC com ponte H', pinos: ['EN', 'IN1', 'IN2'] },
} as const;

export type TipoComponente = keyof typeof TIPOS_COMPONENTE;

export const CORES_LED = ['vermelho', 'verde', 'amarelo', 'azul', 'branco', 'laranja'] as const;

export interface Componente { tipo: TipoComponente; pinos: number[]; cor?: string; id: string }

export class ErroComponentes extends Error {}

const PADRAO_LCD = [12, 11, 5, 4, 3, 2];

export function lerComponentes(texto: string): Componente[] {
  const r: Componente[] = [];
  for (const item of texto.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
    const [tipo, ...resto] = item.split(/\s+/);
    if (!tipo || !(tipo in TIPOS_COMPONENTE)) throw new ErroComponentes(`componente desconhecido: "${tipo}" (use ${Object.keys(TIPOS_COMPONENTE).join(', ')})`);
    const t = tipo as TipoComponente;
    const pinos: number[] = [];
    let cor: string | undefined;
    for (const x of resto) {
      const p = numeroDoPino(x);
      if (p !== null) pinos.push(p);
      else if ((CORES_LED as readonly string[]).includes(x)) cor = x;
      else throw new ErroComponentes(`em "${item}": "${x}" não é um pino (D0–D13, A0–A5) nem uma cor`);
    }
    const esperados = TIPOS_COMPONENTE[t].pinos.length;
    if (t === 'lcd' && pinos.length === 0) pinos.push(...PADRAO_LCD);
    if (pinos.length !== esperados) throw new ErroComponentes(`"${item}": ${TIPOS_COMPONENTE[t].nome} precisa de ${esperados} pino${esperados > 1 ? 's' : ''} (${TIPOS_COMPONENTE[t].pinos.join(', ')})`);
    if ((t === 'pot' || t === 'ldr' || t === 'temperatura') && pinos[0]! < 14) throw new ErroComponentes(`"${item}": sensores analógicos vão num pino A0–A5`);
    r.push({ tipo: t, pinos, ...(cor ? { cor } : {}), id: `${t}-${r.length}` });
  }
  return r;
}

export function textoDosComponentes(cs: Componente[]): string {
  return cs.map((c) => [c.tipo, ...c.pinos.map(nomeDoPino), ...(c.cor ? [c.cor] : [])].join(' ')).join('\n');
}

/** LM35: 10 mV/°C, conversor de 10 bits em 5 V. */
export const temperaturaParaAnalogico = (c: number) => Math.round((c * 10) / (5000 / 1024));
/** LDR num divisor com 10 kΩ: mais luz, tensão maior (0–100% → 0–1023, curva suave). */
export const luzParaAnalogico = (pct: number) => Math.round(1023 * Math.pow(Math.max(0, Math.min(100, pct)) / 100, 0.7));
