// Roteiro de entradas de uma simulação rápida: o que acontece "do lado de fora" e quando.
//   duracao=5000; A0=700; 2500 D2=0; 2600 D2=1; 1s serial=42; 3s serial="a\nb"; distancia=30
// Um item sem tempo vale em t = 0. "serial=texto" manda o texto com uma quebra de linha no fim (como o
// monitor serial com "Nova linha"); entre aspas, manda exatamente o texto (com \n, \t).
import type { Entrada } from './placa.ts';
import { numeroDoPino } from './placa.ts';

export interface Roteiro { entradas: Entrada[]; duracaoMs: number | null }

export class ErroRoteiro extends Error {}

function lerTempo(t: string): number {
  const m = /^(\d+(?:[.,]\d+)?)\s*(ms|s)?$/.exec(t.trim());
  if (!m) throw new ErroRoteiro(`tempo inválido: "${t}" (use 2500, 2500ms ou 2.5s)`);
  const v = Number(m[1]!.replace(',', '.'));
  return m[2] === 's' ? v * 1000 : v;
}

function itens(texto: string): string[] {
  // Separa por ; ou quebra de linha, mas não dentro de aspas.
  const r: string[] = [];
  let atual = '', aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (c === '"' && texto[i - 1] !== '\\') aspas = !aspas;
    if (!aspas && (c === ';' || c === '\n')) { r.push(atual); atual = ''; } else atual += c;
  }
  r.push(atual);
  return r.map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));
}

export function lerRoteiro(texto: string): Roteiro {
  const entradas: Entrada[] = [];
  let duracaoMs: number | null = null;
  for (const item of itens(texto)) {
    const m = /^(?:(\d+(?:[.,]\d+)?\s*(?:ms|s)?)\s+)?([A-Za-z]\w*)\s*=\s*(.*)$/s.exec(item);
    if (!m) throw new ErroRoteiro(`não entendi "${item}" (exemplo: 2500 D2=0)`);
    const t = m[1] ? lerTempo(m[1]) : 0;
    const alvo = m[2]!;
    const bruto = m[3]!.trim();
    if (/^duracao$/i.test(alvo)) { duracaoMs = lerTempo(bruto); continue; }
    if (alvo === 'serial') {
      const valor = bruto.startsWith('"') && bruto.endsWith('"') && bruto.length >= 2
        ? bruto.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"')
        : bruto + '\n';
      entradas.push({ t, alvo, valor });
      continue;
    }
    if (alvo === 'distancia') { entradas.push({ t, alvo, valor: Number(bruto.replace(',', '.')) }); continue; }
    if (numeroDoPino(alvo) === null) throw new ErroRoteiro(`pino desconhecido: "${alvo}" (use D0–D13, A0–A5, serial ou distancia)`);
    const v = /^(HIGH|alto)$/i.test(bruto) ? 1 : /^(LOW|baixo)$/i.test(bruto) ? 0 : /^solto$/i.test(bruto) ? '' : Number(bruto);
    if (v !== '' && !Number.isFinite(v)) throw new ErroRoteiro(`valor inválido em "${item}"`);
    entradas.push({ t, alvo: alvo.toUpperCase(), valor: v });
  }
  entradas.sort((a, b) => a.t - b.t);
  return { entradas, duracaoMs };
}
