// Executar um programa RISC-V do começo ao fim (runner, correção e validador): montar, preparar o estado
// inicial, rodar com limite de instruções e descrever o estado final que a correção confere.
import type { Diagnostic, RunResult } from '../runners/types.ts';
import { ErroExecucao, Maquina, numeroDoRegistrador } from './cpu.ts';
import type { Ferramentas } from './montador.ts';

/** Limite de instruções no lugar do timeout (≈ 0,1 s): passou disso, é laço infinito. */
export const LIMITE_INSTRUCOES = 2_000_000;

const NUMERO = /^-?(0x[0-9a-f]+|0b[01]+|\d+)$/i;

/** "42", "-3", "0x2A", "0b101", "'A'" → número de 32 bits. */
export function lerNumero(s: string): number | null {
  const t = s.trim();
  if (/^'.'$/.test(t)) return t.charCodeAt(1);
  if (!NUMERO.test(t)) return null;
  const neg = t.startsWith('-');
  const corpo = neg ? t.slice(1) : t;
  const v = /^0b/i.test(corpo) ? parseInt(corpo.slice(2), 2) : Number(corpo);
  return (neg ? -v : v) | 0;
}

/**
 * Preparação de um caso: linhas "nome = valor" aplicadas antes de rodar.
 * Registradores (a0 = 5), rótulos do .data (n = 7; vetor = 3 1 2, em palavras; msg = "texto", em bytes com \0),
 * as chaves e botões da placa (sw = 0b101; key = 0b1110) e a entrada das ecalls (entrada = "5\n3").
 */
export interface Preparacao {
  registradores: [number, number][];
  rotulos: [string, number[] | string][];
  sw?: number;
  key?: number;
  entrada?: string;
}

export function lerPreparacao(texto: string): Preparacao | string {
  const p: Preparacao = { registradores: [], rotulos: [] };
  for (const bruta of texto.split('\n')) {
    const l = bruta.trim();
    if (!l || l.startsWith('#')) continue;
    const m = /^([A-Za-z_.$][\w.$]*)\s*=\s*(.+)$/.exec(l);
    if (!m) return `linha "${l}": use "nome = valor"`;
    const [, nome, valor] = m as unknown as [string, string, string];
    if (valor.startsWith('"')) {
      let s: unknown;
      try { s = JSON.parse(valor); } catch { return `linha "${l}": texto entre aspas inválido`; }
      if (nome === 'entrada') p.entrada = String(s);
      else p.rotulos.push([nome, String(s)]);
      continue;
    }
    const nums = valor.split(/[\s,]+/).filter(Boolean).map(lerNumero);
    if (nums.some((n) => n === null)) return `linha "${l}": valor inválido`;
    const r = numeroDoRegistrador(nome);
    if (nome === 'sw' || nome === 'key') p[nome] = nums[0]!;
    else if (r !== undefined) {
      if (nums.length !== 1) return `linha "${l}": um registrador recebe um número só`;
      p.registradores.push([r, nums[0]!]);
    } else p.rotulos.push([nome, nums as number[]]);
  }
  return p;
}

function aplicar(maq: Maquina, p: Preparacao) {
  for (const [r, v] of p.registradores) if (r) maq.reg[r] = v;
  for (const [nome, v] of p.rotulos) {
    const a = maq.m.rotulos.get(nome);
    if (a === undefined) throw new ErroExecucao(`o rótulo "${nome}" não existe no seu código (o exercício muda o valor dele)`);
    const bytes = typeof v === 'string' ? [...new TextEncoder().encode(v), 0] : v.flatMap((x) => [x & 255, (x >>> 8) & 255, (x >>> 16) & 255, (x >>> 24) & 255]);
    if (a < 0 || a + bytes.length > maq.mem.length) throw new ErroExecucao(`o rótulo "${nome}" está fora da memória`);
    maq.mem.set(bytes, a);
  }
  if (p.sw !== undefined) maq.sw = p.sw;
  if (p.key !== undefined) maq.key = p.key;
  if (p.entrada !== undefined) maq.entrada = p.entrada;
}

export interface Execucao { r: RunResult; maquina?: Maquina }

const linhaDoPc = (maq: Maquina) => maq.m.pcLinha.get(maq.pc);

/** Monta, prepara e roda até o fim. */
export function executarRiscv(f: Ferramentas, codigo: string, entrada: string, preparacao = '', limite = LIMITE_INSTRUCOES): Execucao {
  const t0 = performance.now();
  const m = f.montar(codigo);
  if (m.erros.length) {
    const diagnostics: Diagnostic[] = m.erros.map((e) => ({ line: Math.max(1, e.linha), col: 1, severity: 'error', message: e.mensagem }));
    return { r: { status: 'compile_error', stdout: '', stderr: m.erros.map((e) => (e.linha ? `linha ${e.linha}: ${e.mensagem}` : e.mensagem)).join('\n'), timeMs: 0, diagnostics } };
  }
  const maq = new Maquina(m, entrada, false);
  const prep = lerPreparacao(preparacao);
  if (typeof prep === 'string') throw new Error(`preparação inválida: ${prep}`);
  try { aplicar(maq, prep); } catch (e) {
    return { r: { status: 'runtime_error', stdout: '', stderr: e instanceof Error ? e.message : String(e), timeMs: 0 }, maquina: maq };
  }
  const p = maq.rodar(limite);
  const timeMs = Math.round(performance.now() - t0);
  const base = { stdout: maq.saida, timeMs };
  if (p === 'limite' || p === 'breakpoint') {
    return { r: { ...base, status: 'timeout', stderr: `Mais de ${limite.toLocaleString('pt-BR')} instruções executadas: laço infinito? (a última foi na linha ${linhaDoPc(maq) ?? '?'})` }, maquina: maq };
  }
  if (p.tipo === 'erro') {
    const linha = linhaDoPc(maq);
    return {
      r: {
        ...base, status: 'runtime_error', stderr: linha ? `linha ${linha}: ${p.mensagem}` : p.mensagem,
        ...(linha ? { diagnostics: [{ line: linha, col: 1, severity: 'error' as const, message: p.mensagem }] } : {}),
      },
      maquina: maq,
    };
  }
  return { r: { ...base, status: 'ok', stderr: '' }, maquina: maq };
}

// ---------- o que a correção confere ----------

/**
 * Itens do "conferir": registradores (a0), rótulos (soma = 1 palavra; vetor:5 = 5 palavras; msg:texto = texto até
 * o \0; tabela:8b = 8 bytes), a saída das ecalls (saida) e a placa (leds, hex).
 */
export type ItemConferir =
  | { tipo: 'reg'; nome: string; r: number }
  | { tipo: 'rotulo'; nome: string; n: number; bytes: boolean }
  | { tipo: 'texto'; nome: string }
  | { tipo: 'saida' | 'leds' | 'hex'; nome: string }
  /** Bolhas por dependência de dados no pipeline de 5 estágios com forwarding (src/organizacao/pipeline.ts). */
  | { tipo: 'bolhas'; nome: string };

export function lerConferir(texto: string): ItemConferir[] | string {
  const itens: ItemConferir[] = [];
  for (const t of texto.split(/[\s,]+/).filter(Boolean)) {
    if (t === 'saida' || t === 'leds' || t === 'hex' || t === 'bolhas') { itens.push({ tipo: t, nome: t }); continue; }
    const r = numeroDoRegistrador(t);
    if (r !== undefined) { itens.push({ tipo: 'reg', nome: t, r }); continue; }
    const m = /^([A-Za-z_.$][\w.$]*)(?::(\d+)(b?)|:(texto))?$/.exec(t);
    if (!m) return `"${t}" não é um item válido (use a0, soma, vetor:5, msg:texto, saida, leds, hex ou bolhas)`;
    if (m[4]) itens.push({ tipo: 'texto', nome: m[1]! });
    else itens.push({ tipo: 'rotulo', nome: m[1]!, n: m[2] ? Number(m[2]) : 1, bytes: m[3] === 'b' });
  }
  return itens.length ? itens : 'diga o que conferir';
}

/**
 * Uma linha por item ("a0 = 55", "vetor = 1 2 3", "leds = 0b0000000101"): a correção compara as linhas. As bolhas
 * vêm de fora (o pipeline precisa do rastro da execução, src/organizacao).
 */
export function descreverEstado(maq: Maquina, itens: ItemConferir[], bolhas?: number): string[] {
  return itens.map((it) => {
    switch (it.tipo) {
      case 'bolhas': return `bolhas no pipeline = ${bolhas ?? '?'}`;
      case 'reg': return `${it.nome} = ${maq.reg[it.r]}`;
      case 'saida': return `saída = ${JSON.stringify(maq.saida)}`;
      case 'leds': return `leds = 0b${maq.leds.toString(2).padStart(10, '0')}`;
      case 'hex': return `hex = 0x${maq.hex.toString(16).padStart(6, '0')}`;
      case 'texto': {
        const a = maq.m.rotulos.get(it.nome);
        return a === undefined ? `${it.nome}: o rótulo não existe` : `${it.nome} = ${JSON.stringify(maq.texto(a))}`;
      }
      case 'rotulo': {
        const a = maq.m.rotulos.get(it.nome);
        if (a === undefined) return `${it.nome}: o rótulo não existe`;
        const tam = it.bytes ? 1 : 4;
        const vals = Array.from({ length: it.n }, (_, i) => {
          const e = a + tam * i;
          return it.bytes ? maq.mem[e] ?? 0 : maq.palavra(e);
        });
        return `${it.nome} = ${vals.join(' ')}`;
      }
    }
  });
}
