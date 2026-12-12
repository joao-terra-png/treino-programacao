// Liga o mundo do robô à placa simulada do Arduino (Fase 17): os motores saem dos pinos da ponte H e os sensores
// entram nos pinos de entrada, com os mesmos números do Robo.h. O mundo anda em passos de 1 ms acompanhando o relógio.
import { MODO, type Placa } from '../arduino/placa.ts';
import type { Mundo } from './mundo.ts';

export const PINOS_ROBO = { ena: 5, in1: 4, in2: 7, enb: 6, in3: 8, in4: 9, encoderEsq: 2, encoderDir: 3, parachoque: 10, linha: [14, 15, 16, 17, 18] };

/** Comando de um motor (−255 a 255) a partir da ponte H: EN dá a velocidade, IN1/IN2 o sentido (iguais = freio). */
function comando(placa: Placa, en: number, a: number, b: number): number {
  const p = placa.pinos[en]!;
  if (p.modo !== MODO.OUTPUT) return 0;
  const vel = p.pwm ?? (p.nivel ? 255 : 0);
  const saida = (k: number) => placa.pinos[k]!.modo === MODO.OUTPUT && placa.pinos[k]!.nivel === 1 && placa.pinos[k]!.pwm === null;
  const ia = saida(a), ib = saida(b);
  return ia && !ib ? vel : !ia && ib ? -vel : 0;
}

export function ligarRobo(placa: Placa, mundo: Mundo, aoTerminar: () => void) {
  const P = PINOS_ROBO;
  let us = 0;
  const sensores = () => {
    mundo.linha.forEach((v, i) => {
      const p = P.linha[i]!;
      placa.pinos[p]!.analogico = v;
      placa.sensor(p, v > 512 ? 1 : 0);
    });
    placa.sensor(P.encoderEsq, mundo.bordasE % 2);
    placa.sensor(P.encoderDir, mundo.bordasD % 2);
    placa.sensor(P.parachoque, mundo.bateu ? 0 : null);
    placa.distancia = mundo.medirDistancia();
  };
  sensores();
  placa.aoAvancar = (agora) => {
    while (us + 1000 <= agora) {
      mundo.avancar(0.001, comando(placa, P.ena, P.in1, P.in2), comando(placa, P.enb, P.in3, P.in4));
      us += 1000;
      sensores();
      if (mundo.cumpriuTudo()) aoTerminar();
    }
  };
}
