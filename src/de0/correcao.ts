// Correção "verilog": o simulador DE0-CV (modo embutido, comando rodarVetores) roda os vetores de teste ciclo a ciclo e
// diz o que passou; aqui a resposta dele vira o resultado comum da correção (src/conteudo/correcao.ts), para o painel,
// as submissões e as estatísticas. Puro (sem DOM): usado pela página e pelo validador.
import type { ResultadoCaso, ResultadoCorrecao } from '../conteudo/correcao.ts';
import type { Diagnostic } from '../runners/types.ts';
import { separarArquivos } from '../conteudo/arquivos.ts';

/** Os arquivos do código do aluno (pacote ou um arquivo só, que vira top.sv). */
export function arquivosDoCodigo(codigo: string): Record<string, string> {
  const pacote = separarArquivos(codigo);
  return pacote ? Object.fromEntries(pacote.map((a) => [a.nome, a.texto])) : { 'top.sv': codigo };
}

export type Valor = number | string;

/** Um vetor de teste (o formato do rodarVetores do simulador, mais `oculto`). */
export interface Vetor {
  nome?: string;
  entradas?: Record<string, number>;
  ciclos?: number;
  esperado?: { LEDR?: Valor; HEX?: string | (string | number | null)[]; sinais?: Record<string, Valor> };
  /** Ocultos só rodam no envio; vêm depois dos visíveis (os vetores rodam em sequência, um continua o outro). */
  oculto?: boolean;
}

export interface ErroSintese { arquivo: string | null; linha: number | null; mensagem: string; dica?: string }

export interface RespostaCarregar { ok: boolean; erro?: string; sintetizado?: boolean; erros?: ErroSintese[] }

interface Display { bruto: number; digito: string | null }
export interface RespostaVetores {
  ok: boolean;
  erro?: string;
  passou?: boolean;
  resultados?: {
    indice: number;
    passou: boolean;
    falhas: string[];
    obtido: { ciclos: number; LEDR: number | null; HEX: (Display | null)[]; sinais?: Record<string, Valor> };
  }[];
  avisos?: string[];
}

/** Os vetores do "Testar": os visíveis (o começo da lista). */
export function vetoresVisiveis(vetores: Vetor[]): Vetor[] {
  const i = vetores.findIndex((v) => v.oculto);
  return i < 0 ? vetores : vetores.slice(0, i);
}

/** O vetor no formato do simulador (sem `oculto`). */
export function paraSimulador({ oculto: _o, ...v }: Vetor): Omit<Vetor, 'oculto'> {
  return v;
}

const bin = (n: number, bits: number) => n.toString(2).padStart(bits, '0');

/** "SW = 0000000101, KEY0 apertado, 10 ciclos de clock". */
export function descreverEntradas(v: Vetor): string {
  const partes: string[] = [];
  for (const [nome, valor] of Object.entries(v.entradas ?? {})) {
    if (nome === 'KEY') {
      const apertados = [0, 1, 2, 3].filter((b) => !((valor >> b) & 1)).map((b) => `KEY${b}`);
      partes.push(apertados.length ? `${apertados.join(', ')} apertado${apertados.length > 1 ? 's' : ''}` : 'botões soltos');
    } else {
      partes.push(`${nome} = ${nome === 'SW' ? bin(valor, 10) : valor}`);
    }
  }
  const c = v.ciclos ?? 0;
  partes.push(c ? `${c.toLocaleString('pt-BR')} ciclo${c > 1 ? 's' : ''} de clock` : 'sem clock');
  return partes.join(', ');
}

const valorTexto = (v: Valor, bits = 10) => (typeof v === 'number' ? bin(v, bits) : v.replace(/^0b/, ''));

/** "LEDR = 0000000101, HEX = 1A". */
export function descreverEsperado(v: Vetor): string {
  const e = v.esperado ?? {};
  const partes: string[] = [];
  if (e.LEDR !== undefined) partes.push(`LEDR = ${valorTexto(e.LEDR)}`);
  if (e.HEX !== undefined) partes.push(`HEX = ${typeof e.HEX === 'string' ? e.HEX : [...e.HEX].reverse().map((d) => (d === null ? '?' : d)).join(' ')}`);
  for (const [s, valor] of Object.entries(e.sinais ?? {})) partes.push(`${s} = ${typeof valor === 'number' ? valor : valor}`);
  return partes.join(', ') || '(nada a conferir)';
}

/** O que a placa mostrou, nas mesmas unidades do esperado. */
function descreverObtido(v: Vetor, o: NonNullable<RespostaVetores['resultados']>[number]['obtido']): string {
  const e = v.esperado ?? {};
  const partes: string[] = [];
  if (e.LEDR !== undefined) partes.push(`LEDR = ${o.LEDR === null ? '(não existe)' : bin(o.LEDR, 10)}`);
  if (e.HEX !== undefined) {
    const n = e.HEX.length;
    const digitos = o.HEX.slice(0, n).map((d) => (d === null ? '·' : d.digito ?? '?'));
    partes.push(`HEX = ${digitos.reverse().join(typeof e.HEX === 'string' ? '' : ' ')}`);
  }
  for (const s of Object.keys(e.sinais ?? {})) partes.push(`${s} = ${o.sinais?.[s] ?? '(não encontrado)'}`);
  return partes.join(', ');
}

/** Erros de síntese do Yosys -> diagnósticos do editor (com o arquivo) e o texto do painel. */
export function errosDeSintese(erros: ErroSintese[]): { diagnostics: Diagnostic[]; texto: string } {
  return {
    diagnostics: erros
      .filter((e) => e.linha)
      .map((e) => ({ line: e.linha!, col: 1, severity: 'error' as const, message: e.dica ? `${e.mensagem}\n${e.dica}` : e.mensagem, ...(e.arquivo ? { arquivo: e.arquivo } : {}) })),
    texto: erros.map((e) => `${e.arquivo ? `${e.arquivo}${e.linha ? `:${e.linha}` : ''}: ` : ''}${e.mensagem}${e.dica ? `\n→ ${e.dica}` : ''}`).join('\n'),
  };
}

/** Resultado de um projeto que não sintetizou (ou que o simulador recusou). */
export function resultadoSemCircuito(vetores: Vetor[], erro: { erros?: ErroSintese[]; mensagem?: string }): ResultadoCorrecao {
  const { diagnostics, texto } = errosDeSintese(erro.erros ?? []);
  return {
    veredito: 'compile_error',
    casos: [{ indice: 0, oculto: false, veredito: 'compile_error', entrada: '', esperado: '', obtido: '', stderr: erro.mensagem ?? texto, timeMs: 0 }],
    naoExecutados: Math.max(0, vetores.length - 1),
    timeMs: 0,
    diagnostics,
  };
}

/** A resposta do rodarVetores -> resultado da correção (um caso por vetor). */
export function resultadoDosVetores(vetores: Vetor[], r: RespostaVetores, timeMs = 0): ResultadoCorrecao {
  if (!r.ok || !r.resultados) {
    return { veredito: 'runtime_error', casos: [{ indice: 0, oculto: false, veredito: 'runtime_error', entrada: '', esperado: '', obtido: '', stderr: r.erro ?? 'O simulador não respondeu.', timeMs: 0 }], naoExecutados: 0, timeMs, diagnostics: [] };
  }
  const casos: ResultadoCaso[] = r.resultados.map((res) => {
    const v = vetores[res.indice]!;
    return {
      indice: res.indice,
      oculto: !!v.oculto,
      veredito: res.passou ? 'aceito' : 'resposta_errada',
      entrada: (v.nome ? `${v.nome}: ` : '') + descreverEntradas(v),
      esperado: descreverEsperado(v),
      obtido: descreverObtido(v, res.obtido),
      stderr: [...res.falhas, ...(res.indice === 0 ? r.avisos ?? [] : [])].join('\n'),
      timeMs: 0,
    };
  });
  return {
    veredito: casos.some((c) => c.veredito !== 'aceito') ? 'resposta_errada' : 'aceito',
    casos,
    naoExecutados: vetores.length - casos.length,
    timeMs,
    diagnostics: [],
  };
}
