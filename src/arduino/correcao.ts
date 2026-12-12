// Correção "arduino": roda o sketch do aluno e a solução em cada cenário (roteiro de entradas) e compara o que
// se observa na placa ao longo do tempo simulado: os pinos, a serial, o LCD, os servos e os tons.
// Mesma ideia das correções riscv e sql: a referência é a solução, não uma lista escrita à mão.
import type { ResultadoCaso, ResultadoCorrecao } from '../conteudo/correcao.ts';
import type { RunResult } from '../runners/types.ts';
import { nomeDoPino, numeroDoPino, type Evento } from './placa.ts';

type Texto = string | string[];
const txt = (t: Texto | undefined) => (Array.isArray(t) ? t.join('\n') : t ?? '');

export interface CenarioArduino { nome?: string; roteiro?: Texto; oculto?: boolean }
export interface ExArduino { cenarios: CenarioArduino[]; observar?: string; solucao: Partial<Record<string, Texto>> }

export type RodarArduino = (codigo: string, roteiro: string) => Promise<RunResult>;

/** Uma linha do tempo observável: o que mudou e quando. */
interface Marco { t: number; v: string }

const tolerancia = (t: number) => Math.max(3, t * 0.02);
const ms = (t: number) => `${Math.round(t)} ms`;

function nivel(e: Evento): string | null {
  if (e.tipo === 'pino' && !e.entrada) return e.v ? 'HIGH' : 'LOW';
  if (e.tipo === 'pwm') return `PWM ${e.v}`;
  return null;
}

/** Os itens observados: "pinos" (todos os pinos de saída que mudaram), "D13", "serial", "lcd", "servo", "tom". */
export function itensObservados(observar: string, ...registros: Evento[][]): string[] {
  const itens: string[] = [];
  for (const x of observar.split(/[\s,]+/).filter(Boolean)) {
    if (x === 'pinos') {
      const ps = new Set<number>();
      for (const r of registros) for (const e of r) if (nivel(e) !== null && 'pino' in e) ps.add(e.pino);
      itens.push(...[...ps].sort((a, b) => a - b).map(nomeDoPino));
    } else itens.push(numeroDoPino(x) !== null ? nomeDoPino(numeroDoPino(x)!) : x);
  }
  return [...new Set(itens)];
}

export function linhaDoTempo(eventos: Evento[], item: string): Marco[] {
  const p = numeroDoPino(item);
  const r: Marco[] = [];
  for (const e of eventos) {
    if (p !== null) { if ('pino' in e && e.pino === p) { const v = nivel(e); if (v) r.push({ t: e.t, v }); } }
    else if (item === 'servo' && e.tipo === 'servo') r.push({ t: e.t, v: `${nomeDoPino(e.pino)} em ${e.v}°` });
    else if (item === 'tom' && e.tipo === 'tom') r.push({ t: e.t, v: e.v ? `${nomeDoPino(e.pino)} tocando ${e.v} Hz` : `${nomeDoPino(e.pino)} em silêncio` });
    else if (item === 'lcd' && e.tipo === 'lcd') r.push({ t: e.t, v: e.v.split('\n').map((l) => `[${l.trimEnd()}]`).join(' ') });
  }
  return item === 'lcd' ? telasDuradouras(r) : r;
}

/** LCD: o que o olho vê. Telas que duram menos de 5 ms (o clear() antes de reescrever) e repetições não contam. */
function telasDuradouras(r: Marco[]): Marco[] {
  const s: Marco[] = [];
  r.forEach((m, i) => {
    const proximo = r[i + 1];
    if (proximo && proximo.t - m.t < 5) return;
    if (s.at(-1)?.v !== m.v) s.push(m);
  });
  return s;
}

const normalizarSerial = (s: string) => s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n+$/, '');

/** Primeira diferença entre as duas linhas do tempo (null = iguais dentro da tolerância de tempo). */
export function compararLinhas(item: string, esperado: Marco[], obtido: Marco[]): string | null {
  for (let i = 0; i < Math.max(esperado.length, obtido.length); i++) {
    const e = esperado[i], o = obtido[i];
    if (!o) return `${item}: esperava ${e!.v} em ${ms(e!.t)}, mas não mudou mais (${obtido.length} mudança${obtido.length === 1 ? '' : 's'} no total)`;
    if (!e) return `${item}: mudou para ${o.v} em ${ms(o.t)}, e não deveria mudar mais`;
    if (e.v !== o.v) return `${item}: em ${ms(e.t)} esperava ${e.v}, veio ${o.v}${Math.abs(e.t - o.t) > tolerancia(e.t) ? ` em ${ms(o.t)}` : ''}`;
    if (Math.abs(e.t - o.t) > tolerancia(e.t)) return `${item}: esperava ${e.v} em ${ms(e.t)}, veio em ${ms(o.t)}`;
  }
  return null;
}

function resumo(item: string, marcos: Marco[]): string {
  const max = 10;
  const partes = marcos.slice(0, max).map((m) => `${m.v} (${ms(m.t)})`);
  return `${item}: ${marcos.length ? partes.join(' → ') + (marcos.length > max ? ` … +${marcos.length - max}` : '') : 'sem mudanças'}`;
}

export interface Comparacao { iguais: boolean; motivo: string | null; esperado: string; obtido: string }

export function compararExecucoes(observar: string, esperado: RunResult, obtido: RunResult): Comparacao {
  const ee = esperado.arduino?.eventos ?? [], eo = obtido.arduino?.eventos ?? [];
  const itens = itensObservados(observar, ee, eo);
  let motivo: string | null = null;
  const linhasE: string[] = [], linhasO: string[] = [];
  for (const item of itens) {
    if (item === 'serial') {
      const se = normalizarSerial(esperado.stdout), so = normalizarSerial(obtido.stdout);
      linhasE.push(`serial:\n${se || '(nada)'}`);
      linhasO.push(`serial:\n${so || '(nada)'}`);
      if (se !== so && !motivo) {
        const le = se.split('\n'), lo = so.split('\n');
        const i = le.findIndex((l, k) => l !== lo[k]);
        const k = i < 0 ? le.length : i;
        motivo = `serial: na linha ${k + 1} esperava ${le[k] !== undefined ? `"${le[k]}"` : 'o fim da saída'}, veio ${lo[k] !== undefined ? `"${lo[k]}"` : 'o fim da saída'}`;
      }
      continue;
    }
    const me = linhaDoTempo(ee, item), mo = linhaDoTempo(eo, item);
    linhasE.push(resumo(item, me));
    linhasO.push(resumo(item, mo));
    motivo ??= compararLinhas(item, me, mo);
  }
  return { iguais: motivo === null, motivo, esperado: linhasE.join('\n'), obtido: linhasO.join('\n') };
}

/** A correção completa. `envio` inclui os cenários ocultos. */
export async function corrigirArduino(ex: ExArduino, codigo: string, rodar: RodarArduino, envio: boolean): Promise<ResultadoCorrecao> {
  const observar = ex.observar ?? 'pinos serial';
  const cenarios = ex.cenarios.map((c, indice) => ({ ...c, indice, roteiro: txt(c.roteiro) })).filter((c) => envio || !c.oculto);
  const casos: ResultadoCaso[] = [];
  const doAluno: RunResult[] = [];
  // Primeiro todos os cenários do aluno, depois os da solução: o worker guarda a última compilação.
  for (const c of cenarios) {
    const r = await rodar(codigo, c.roteiro);
    doAluno.push(r);
    if (r.status === 'compile_error' || r.status === 'timeout') break;
  }
  let diagnostics = doAluno[0]?.diagnostics ?? [];
  for (let i = 0; i < doAluno.length; i++) {
    const c = cenarios[i]!, r = doAluno[i]!;
    const base = { indice: c.indice, oculto: !!c.oculto, entrada: [c.nome, c.roteiro].filter(Boolean).join('\n') || '(sem entradas)', timeMs: r.timeMs };
    if (r.status !== 'ok') {
      casos.push({ ...base, veredito: r.status === 'compile_error' ? 'compile_error' : r.status === 'timeout' ? 'timeout' : 'runtime_error', esperado: '', obtido: r.stdout, stderr: r.stderr });
      continue;
    }
    const s = await rodar(txt(ex.solucao.arduino), c.roteiro);
    if (s.status !== 'ok') throw new Error(`a solução do exercício falhou no cenário ${c.indice + 1}: ${s.stderr}`);
    const cmp = compararExecucoes(observar, s, r);
    casos.push({ ...base, veredito: cmp.iguais ? 'aceito' : 'resposta_errada', esperado: cmp.esperado, obtido: cmp.obtido, stderr: cmp.motivo ?? '' });
  }
  diagnostics = doAluno.find((r) => r.diagnostics?.length)?.diagnostics ?? diagnostics;
  const falha = casos.find((c) => c.veredito !== 'aceito');
  return {
    veredito: falha ? falha.veredito : casos.length ? 'aceito' : 'compile_error',
    casos, naoExecutados: cenarios.length - casos.length,
    timeMs: Math.max(0, ...casos.map((c) => c.timeMs)), diagnostics,
  };
}
