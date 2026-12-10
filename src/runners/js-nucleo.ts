// Execução de JavaScript "de console" (sem DOM): stdin por prompt(), saída por console.log.
// executarJs é AUTOCONTIDA: o worker a chama direto e o validador a roda no Chrome (page.evaluate).
import type { RunResult } from './types.ts';

export interface ArgsJs {
  codigo: string;
  entrada: string;
  /** Módulos prontos que o código pode importar ("./util.js" → código). */
  modulos: Record<string, string>;
  /** String(apiSimulada) — instalada no fetch. */
  api: string;
  /** Bibliotecas que o código importa pelo nome (import express from 'express'): nome → código do módulo. */
  bibliotecas?: Record<string, string>;
}

/**
 * Roda o código como módulo (import/export e await no topo funcionam) e espera os timers e os fetch
 * pendentes. Quem chama cuida do tempo limite (o worker é encerrado).
 */
export async function executarJs(a: ArgsJs): Promise<RunResult> {
  const g = globalThis as unknown as Record<string, unknown>;
  let stdout = '';
  let stderr = '';
  const formatar = (v: unknown): string => {
    if (typeof v === 'string') return v;
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (typeof v === 'function') return `[Function: ${v.name || '(anônima)'}]`;
    if (v === undefined) return 'undefined';
    if (typeof v === 'bigint') return `${v}n`;
    if (v instanceof Map) return `Map(${v.size}) ${JSON.stringify(Object.fromEntries(v))}`;
    if (v instanceof Set) return `Set(${v.size}) ${JSON.stringify([...v])}`;
    try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
  };
  const c = console as unknown as Record<string, unknown>;
  const originais = { log: c.log, info: c.info, warn: c.warn, error: c.error };
  c.log = c.info = (...x: unknown[]) => { stdout += `${x.map(formatar).join(' ')}\n`; };
  c.warn = c.error = (...x: unknown[]) => { stderr += `${x.map(formatar).join(' ')}\n`; };
  const linhas = a.entrada.split('\n');
  if (linhas[linhas.length - 1] === '') linhas.pop();
  g.prompt = () => (linhas.length ? linhas.shift()! : null);

  // Timers pendentes: o programa só termina quando eles acabam (ou o tempo limite estoura).
  const st = setTimeout, ct = clearTimeout, si = setInterval, ci = clearInterval;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const intervalos = new Set<ReturnType<typeof setInterval>>();
  g.setTimeout = (f: (...x: unknown[]) => void, ms?: number, ...x: unknown[]) => {
    const id = st(() => { timers.delete(id); f(...x); }, ms);
    timers.add(id);
    return id;
  };
  g.clearTimeout = (id: ReturnType<typeof setTimeout>) => { timers.delete(id); ct(id); };
  g.setInterval = (f: (...x: unknown[]) => void, ms?: number, ...x: unknown[]) => { const id = si(f, ms, ...x); intervalos.add(id); return id; };
  g.clearInterval = (id: ReturnType<typeof setInterval>) => { intervalos.delete(id); ci(id); };
  const fetchAntes = g.fetch;
  (0, eval)(`(${a.api})`)(globalThis);
  let pendentes = 0;
  const fetchSimulado = g.fetch as typeof fetch;
  g.fetch = (...x: Parameters<typeof fetch>) => { pendentes++; return fetchSimulado(...x).finally(() => { pendentes--; }); };

  let erro: unknown = null;
  const aoErro = (e: ErrorEvent) => { e.preventDefault?.(); erro ??= e.error ?? new Error(e.message); };
  const aoRejeitar = (e: PromiseRejectionEvent) => { e.preventDefault?.(); erro ??= e.reason; };
  globalThis.addEventListener?.('error', aoErro as EventListener);
  globalThis.addEventListener?.('unhandledrejection', aoRejeitar as EventListener);

  const urls: string[] = [];
  const blob = (codigo: string) => { const u = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' })); urls.push(u); return u; };
  const trocarImports = (codigo: string, mapa: Record<string, string>) =>
    codigo.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"'\n]+)\2/g, (m, antes: string, q: string, nome: string) => (mapa[nome] ? `${antes}${q}${mapa[nome]}${q}` : m));
  // Módulos prontos podem importar os anteriores da lista.
  const mapa: Record<string, string> = {};
  for (const [nome, codigo] of Object.entries(a.bibliotecas ?? {})) if (a.codigo.includes(nome)) mapa[nome] = blob(codigo);
  for (const [nome, codigo] of Object.entries(a.modulos)) mapa[nome] = blob(trocarImports(codigo, mapa));
  // A marca na primeira linha (sem quebrar linha) separa erro de sintaxe (nada rodou) de erro em execução.
  g.__comecou = false;
  const url = blob(`globalThis.__comecou = true;${trocarImports(a.codigo, mapa)}`);

  const t0 = performance.now();
  let status: RunResult['status'] = 'ok';
  try {
    await import(/* @vite-ignore */ url);
    const espera = (ms: number) => new Promise((r) => st(r, ms));
    await espera(0);
    while (!erro && (timers.size || intervalos.size || pendentes)) await espera(5);
  } catch (e) {
    erro = e;
    if (!g.__comecou) status = 'compile_error';
  }
  const timeMs = Math.round(performance.now() - t0);
  for (const id of timers) ct(id);
  for (const id of intervalos) ci(id);
  Object.assign(c, originais);
  Object.assign(g, { setTimeout: st, clearTimeout: ct, setInterval: si, clearInterval: ci, fetch: fetchAntes });
  globalThis.removeEventListener?.('error', aoErro as EventListener);
  globalThis.removeEventListener?.('unhandledrejection', aoRejeitar as EventListener);
  for (const u of urls) URL.revokeObjectURL(u);

  if (!erro) return { status, stdout, stderr, timeMs };
  if (status === 'ok') status = 'runtime_error';
  const e = erro as { name?: string; message?: string; stack?: string };
  const mensagem = e && typeof e === 'object' && 'message' in e ? `${e.name ?? 'Error'}: ${e.message}` : `Uncaught ${formatar(erro)}`;
  // Linha: no stack, o trecho "<url do blob>:linha:coluna".
  const m = new RegExp(`${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:(\\d+):(\\d+)`).exec(e?.stack ?? '');
  const linha = m ? Number(m[1]) : undefined;
  const coluna = m && linha === 1 ? Math.max(1, Number(m[2]) - 'globalThis.__comecou = true;'.length) : m ? Number(m[2]) : 1;
  return {
    status, stdout, timeMs,
    stderr: stderr + mensagem + (linha ? ` (linha ${linha})` : ''),
    ...(linha ? { diagnostics: [{ line: linha, col: coluna, severity: 'error' as const, message: mensagem }] } : {}),
  };
}

/** Explicação em português para as mensagens de erro mais comuns do JavaScript (Chrome e Firefox). */
export function explicarErroJs(mensagem: string): string | null {
  const regras: [RegExp, (m: RegExpExecArray) => string][] = [
    [/Laço infinito\?/, () => 'Confira se a condição do laço chega a ficar falsa (o contador está mudando?).'],
    [/(\S+) is not defined/, (m) => `"${m[1]}" não existe aqui: erro de digitação, faltou declarar com let/const ou foi declarada dentro de outro bloco?`],
    [/Cannot read propert(?:y|ies) of (null|undefined)(?: \(reading '([^']+)'\))?/, (m) =>
      `Você usou ${m[2] ? `".${m[2]}"` : 'uma propriedade'} em algo que é ${m[1]}.` +
      (m[1] === 'null' ? ' O querySelector não achou o elemento? Confira o seletor e se o script roda depois do HTML.' : ' A variável recebeu valor?')],
    [/Cannot set propert(?:y|ies) of (null|undefined)/, (m) => `Você tentou mudar uma propriedade de algo que é ${m[1]} (o elemento existe?).`],
    [/(\S+) is not a function/, (m) => `"${m[1]}" não é uma função: confira o nome (maiúsculas contam) e se ela existe nesse objeto.`],
    [/Assignment to constant variable/, () => 'Uma variável declarada com const não pode receber outro valor: use let se ela precisa mudar.'],
    [/before initialization/, () => 'A variável foi usada antes da linha onde ela é declarada com let/const.'],
    [/has already been declared/, () => 'Esse nome já foi declarado neste bloco: use outro nome ou tire o let/const da segunda vez.'],
    [/Unexpected end of input|missing \} /, () => 'Falta fechar alguma chave }, parêntese ) ou colchete ].'],
    [/Unexpected token|Unexpected identifier|missing \)/, () => 'Erro de sintaxe: confira parênteses, chaves, vírgulas e aspas perto da linha indicada.'],
    [/JSON/, () => 'O texto não é um JSON válido (aspas duplas nas chaves e nada de vírgula sobrando).'],
    [/Failed to fetch|NetworkError/, () => 'O pedido não chegou a lugar nenhum: confira o endereço (a API simulada fica em /api/...).'],
  ];
  for (const [re, f] of regras) { const m = re.exec(mensagem); if (m) return f(m); }
  return null;
}
