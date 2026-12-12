// O controlador PID do bloco :::pid, em TypeScript e sem a placa: o mesmo cálculo que o aluno escreve no sketch
// (erro = posicaoDaLinha, a cada 10 ms), rodando direto no Mundo para o gráfico mudar na hora em que o slider mexe.
import type { Arena } from './arena.ts';
import { Mundo, posicaoDaLinha, type Rastro } from './mundo.ts';

export interface Ganhos { kp: number; ki: number; kd: number; base: number }
export interface ResultadoPid { rastro: Rastro; erros: { t: number; e: number }[]; erroMedio: number }

const DT = 0.01;

export function simularPid(arena: Arena, g: Ganhos): ResultadoPid {
  const m = new Mundo(arena);
  let ultimo = 0, integral = 0, anterior: number | null = null, soma = 0;
  const erros: { t: number; e: number }[] = [];
  while (m.t < arena.tempo - 1e-9) {
    const e = posicaoDaLinha(m.linha) ?? ultimo;
    ultimo = e;
    integral = Math.max(-50, Math.min(50, integral + e * DT)); // limita o acúmulo (anti-windup)
    const d = anterior === null ? 0 : (e - anterior) / DT;
    anterior = e;
    const u = g.kp * e + g.ki * integral + g.kd * d;
    m.avancar(DT, g.base + u, g.base - u);
    erros.push({ t: m.t, e });
    soma += Math.abs(e);
  }
  return { rastro: m.rastro(), erros, erroMedio: erros.length ? soma / erros.length : 0 };
}
