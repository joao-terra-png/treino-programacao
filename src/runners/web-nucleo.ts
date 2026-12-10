// Núcleo da trilha Web (sem DOM no módulo: o validador também importa este arquivo no Node).
// - protegerLacos: injeta uma checagem de tempo nas condições dos laços (o iframe roda na mesma thread
//   da página em muitos navegadores; sem isso, um while(true) travaria o site inteiro).
// - montarDocumento: o HTML do aluno + o "harness" (console, erros, API simulada, verificações) num srcdoc.
// - harnessPagina, apiSimulada e rodarNoIframe são funções AUTOCONTIDAS: viram texto (String(fn)) para
//   entrar no iframe ou no page.evaluate do validador. Não use nada de fora delas (nem imports).

import type { Diagnostic, RunResult } from './types.ts';

/** Mensagem do iframe para a página. */
export type MensagemIframe =
  | { tipo: 'console'; nivel: 'log' | 'info' | 'warn' | 'error'; texto: string }
  | { tipo: 'erro'; mensagem: string; linha?: number }
  | { tipo: 'navegou' }
  /** Modo execução: a página carregou e os timers/fetch pendentes acabaram (ou passou 1,5 s). */
  | { tipo: 'pronto' }
  /** Modo verificação: o teste terminou. */
  | { tipo: 'fim'; ok: boolean; mensagem?: string };

export interface ResultadoIframe {
  status: 'ok' | 'timeout' | 'navegou';
  console: { nivel: string; texto: string }[];
  erros: { mensagem: string; linha?: number }[];
  /** Só nas verificações. */
  fim?: { ok: boolean; mensagem?: string };
  timeMs: number;
}

// ---------- tokenizador mínimo de JavaScript (para achar os laços) ----------

interface Token { tipo: 'nome' | 'pont' | 'outro'; texto: string; ini: number; fim: number }

/** Tokens de JS sem strings, comentários, regex e templates (só nomes e pontuação, com posições). */
export function tokensJs(js: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const n = js.length;
  // Depois destes, "/" começa uma regex (e não uma divisão).
  const antesDeRegex = (t: Token | undefined) => !t || (t.tipo === 'pont' && !/^[)\]}]$/.test(t.texto)) ||
    (t.tipo === 'nome' && /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/.test(t.texto));
  const pularString = (q: string) => { i++; while (i < n && js[i] !== q) { if (js[i] === '\\') i++; else if (js[i] === '\n') break; i++; } i++; };
  const pularTemplate = (): void => {
    i++;
    while (i < n && js[i] !== '`') {
      if (js[i] === '\\') { i += 2; continue; }
      if (js[i] === '$' && js[i + 1] === '{') {
        i += 2;
        let prof = 1;
        while (i < n && prof > 0) {
          const c = js[i]!;
          if (c === '`') { pularTemplate(); continue; }
          if (c === '"' || c === "'") { pularString(c); continue; }
          if (c === '{') prof++;
          else if (c === '}') prof--;
          i++;
        }
        continue;
      }
      i++;
    }
    i++;
  };
  while (i < n) {
    const c = js[i]!;
    const ini = i;
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && js[i + 1] === '/') { while (i < n && js[i] !== '\n') i++; continue; }
    if (c === '/' && js[i + 1] === '*') { const f = js.indexOf('*/', i + 2); i = f < 0 ? n : f + 2; continue; }
    if (c === '"' || c === "'") { pularString(c); out.push({ tipo: 'outro', texto: 's', ini, fim: i }); continue; }
    if (c === '`') { pularTemplate(); out.push({ tipo: 'outro', texto: 't', ini, fim: i }); continue; }
    if (c === '/' && antesDeRegex(out[out.length - 1])) {
      i++;
      let classe = false;
      while (i < n && js[i] !== '\n') {
        if (js[i] === '\\') { i += 2; continue; }
        if (js[i] === '[') classe = true;
        else if (js[i] === ']') classe = false;
        else if (js[i] === '/' && !classe) break;
        i++;
      }
      i++;
      while (i < n && /\w/.test(js[i]!)) i++;
      out.push({ tipo: 'outro', texto: 'r', ini, fim: i });
      continue;
    }
    if (/[\p{L}_$]/u.test(c)) {
      while (i < n && /[\p{L}\p{N}_$]/u.test(js[i]!)) i++;
      out.push({ tipo: 'nome', texto: js.slice(ini, i), ini, fim: i });
      continue;
    }
    if (/\d/.test(c)) { while (i < n && /[\w.]/.test(js[i]!)) i++; out.push({ tipo: 'outro', texto: 'n', ini, fim: i }); continue; }
    i++;
    out.push({ tipo: 'pont', texto: c, ini, fim: i });
  }
  return out;
}

/**
 * Troca a condição de cada `while`/`for(;;)` por `__guarda(linha) && (condição)`. Não muda o número de
 * linhas (os erros continuam apontando a linha certa). `for…of` e `for…in` ficam como estão (terminam).
 */
export function protegerLacos(js: string, linhaInicial = 1): string {
  const toks = tokensJs(js);
  const insercoes: { pos: number; texto: string }[] = [];
  const linhaDe = (pos: number) => linhaInicial + (js.slice(0, pos).match(/\n/g)?.length ?? 0);
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k]!;
    if (t.tipo !== 'nome' || (t.texto !== 'while' && t.texto !== 'for') || toks[k - 1]?.texto === '.') continue;
    let a = k + 1;
    if (toks[a]?.texto === 'await') a++;
    if (toks[a]?.texto !== '(') continue;
    // Parêntese que fecha e os ";" no primeiro nível.
    let prof = 0;
    let fecha = -1;
    const pv: number[] = [];
    for (let j = a; j < toks.length; j++) {
      const x = toks[j]!.texto;
      if (toks[j]!.tipo !== 'pont') continue;
      if (x === '(' || x === '[' || x === '{') prof++;
      else if (x === ')' || x === ']' || x === '}') { prof--; if (prof === 0) { fecha = j; break; } }
      else if (x === ';' && prof === 1) pv.push(j);
    }
    if (fecha < 0) continue;
    const guarda = `__guarda(${linhaDe(t.ini)})`;
    let ini: number, fim: number;
    if (t.texto === 'while') { ini = toks[a]!.fim; fim = toks[fecha]!.ini; }
    else if (pv.length === 2) { ini = toks[pv[0]!]!.fim; fim = toks[pv[1]!]!.ini; }
    else continue;
    if (js.slice(ini, fim).trim() === '') insercoes.push({ pos: ini, texto: guarda });
    else insercoes.push({ pos: ini, texto: `${guarda} && (` }, { pos: fim, texto: ')' });
  }
  insercoes.sort((x, y) => y.pos - x.pos);
  let r = js;
  for (const ins of insercoes) r = r.slice(0, ins.pos) + ins.texto + r.slice(ins.pos);
  return r;
}

// ---------- scripts dentro do HTML ----------

/** Trechos de JavaScript de um HTML (conteúdo dos <script> clássicos e de módulo), com posições. */
export function scriptsDoHtml(html: string): { ini: number; fim: number }[] {
  const r: { ini: number; fim: number }[] = [];
  // Sem </script> (o aluno ainda está digitando), o script vai até o fim, como no navegador.
  const re = /<script\b([^>]*)>([\s\S]*?)(?:<\/script\s*>|$(?![\s\S]))/gi;
  for (let m; (m = re.exec(html)); ) {
    const tipo = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1]!)?.[1]?.toLowerCase();
    if (tipo && tipo !== 'module' && !tipo.includes('javascript')) continue;
    if (/\bsrc\s*=/i.test(m[1]!)) continue;
    const ini = m.index + m[0].indexOf('>') + 1;
    r.push({ ini, fim: ini + m[2]!.length });
  }
  return r;
}

/**
 * O HTML com tudo que não é script trocado por espaços (as quebras de linha ficam): as posições são as
 * mesmas do original. É o "arquivo JavaScript" que o TypeScript analisa no autocomplete do HTML.
 */
export function jsDoHtml(html: string): string {
  const partes = scriptsDoHtml(html);
  let r = '';
  let ultimo = 0;
  for (const p of partes) {
    r += html.slice(ultimo, p.ini).replace(/[^\n]/g, ' ') + html.slice(p.ini, p.fim);
    ultimo = p.fim;
  }
  return r + html.slice(ultimo).replace(/[^\n]/g, ' ');
}

// ---------- documento do iframe ----------

export interface OpcoesDocumento {
  /** Identifica as mensagens deste iframe. */
  canal: string;
  /** Código de uma verificação (corpo de função assíncrona com os ajudantes de teste). */
  verificacao?: string;
  /** Linhas lidas por prompt(). */
  entrada?: string;
  /** Módulos prontos que o código pode importar ("./util.js" → código). */
  modulos?: Record<string, string>;
}

/** Troca `from "./x.js"` e `import("./x.js")` pela URL do mapa, sem mudar as linhas. */
export const trocarImports = (codigo: string, mapa: Record<string, string>) =>
  codigo.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"'\n]+)\2/g, (m, antes: string, q: string, nome: string) =>
    (mapa[nome] ? `${antes}${q}${mapa[nome]}${q}` : m));

/** Texto seguro para pôr dentro de <script> (sem "</script>" e sem quebras de linha). */
const emScript = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');

/**
 * Monta o srcdoc. O harness entra NA MESMA LINHA do <!DOCTYPE> (ou da primeira linha): assim o número de
 * linha dos erros do navegador é o mesmo do editor. Os scripts do aluno recebem a proteção dos laços.
 */
export function montarDocumento(html: string, op: OpcoesDocumento): string {
  // Os imports dos módulos prontos viram URLs data: no próprio código (como no js-nucleo). Um import map com
  // "./util.js" não serve: o srcdoc herda a base da página e, sem base hierárquica (about:blank no validador),
  // o "./" nem resolve. Um módulo pronto pode importar os anteriores da lista.
  const mapa: Record<string, string> = {};
  for (const [nome, codigo] of Object.entries(op.modulos ?? {})) {
    mapa[nome] = `data:text/javascript;charset=utf-8,${encodeURIComponent(trocarImports(codigo, mapa)).replace(/'/g, '%27')}`;
  }
  let doc = html;
  for (const s of scriptsDoHtml(html).reverse()) {
    const linha = 1 + (html.slice(0, s.ini).match(/\n/g)?.length ?? 0);
    doc = doc.slice(0, s.ini) + trocarImports(protegerLacos(html.slice(s.ini, s.fim), linha), mapa) + doc.slice(s.fim);
  }
  const cfg = { canal: op.canal, verificacao: op.verificacao ?? null, entrada: op.entrada ?? '', api: String(apiSimulada) };
  const cabeca = `<script>(0,eval)(${emScript(`(${String(harnessPagina)})`)})(${emScript(cfg)})</script>`;
  const doctype = /^\s*<!doctype[^>]*>/i.exec(doc);
  return doctype ? doctype[0] + cabeca + doc.slice(doctype[0].length) : cabeca + doc;
}

// ---------- dentro do iframe ----------

interface ConfigHarness { canal: string; verificacao: string | null; entrada: string; api: string }

/** Roda dentro do iframe, antes do código do aluno. AUTOCONTIDA (vira texto). */
export function harnessPagina(cfg: ConfigHarness): void {
  const w = window as unknown as Record<string, unknown> & Window;
  const enviar = (m: Record<string, unknown>) => parent.postMessage({ canal: cfg.canal, ...m }, '*');
  const setTimeoutOriginal = window.setTimeout.bind(window);

  // console → página
  const formatar = (v: unknown): string => {
    if (typeof v === 'string') return v;
    if (v instanceof Element) return `<${v.tagName.toLowerCase()}${v.id ? `#${v.id}` : ''}${v.className && typeof v.className === 'string' ? `.${v.className.trim().split(/\s+/).join('.')}` : ''}>`;
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (typeof v === 'function') return `ƒ ${v.name || '(anônima)'}`;
    try { return v === undefined ? 'undefined' : JSON.stringify(v) ?? String(v); } catch { return String(v); }
  };
  const saida: string[] = [];
  for (const nivel of ['log', 'info', 'warn', 'error'] as const) {
    const original = console[nivel].bind(console);
    console[nivel] = (...args: unknown[]) => {
      const texto = args.map(formatar).join(' ');
      saida.push(texto);
      enviar({ tipo: 'console', nivel, texto });
      original(...args);
    };
  }
  w.alert = (m?: unknown) => console.info(`[alert] ${m === undefined ? '' : formatar(m)}`);
  w.confirm = () => true;
  const linhas = cfg.entrada.split('\n');
  if (linhas[linhas.length - 1] === '') linhas.pop();
  w.prompt = () => (linhas.length ? linhas.shift()! : null);
  // Origem opaca (sandbox sem allow-same-origin): localStorage lança erro. Um substituto em memória.
  try { void window.localStorage; } catch {
    const dados = new Map<string, string>();
    const falso = {
      getItem: (k: string) => dados.get(String(k)) ?? null, setItem: (k: string, v: unknown) => void dados.set(String(k), String(v)),
      removeItem: (k: string) => void dados.delete(String(k)), clear: () => dados.clear(), key: (i: number) => [...dados.keys()][i] ?? null,
      get length() { return dados.size; },
    };
    try { Object.defineProperty(window, 'localStorage', { value: falso, configurable: true }); } catch { /* fica sem */ }
    try { Object.defineProperty(window, 'sessionStorage', { value: { ...falso }, configurable: true }); } catch { /* fica sem */ }
  }

  // Erros não tratados (com a linha do editor: o harness não mudou a numeração).
  const linhaDoErro = (e: ErrorEvent) => {
    const l = (e.error as { linhaGuarda?: number } | null)?.linhaGuarda;
    if (l) return l;
    return e.filename && !e.filename.startsWith('about:') ? undefined : e.lineno || undefined;
  };
  window.addEventListener('error', (e) => enviar({ tipo: 'erro', mensagem: (e.message || String(e.error)).replace(/^Uncaught /, ''), linha: linhaDoErro(e) }));
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { name?: string; message?: string } | undefined;
    enviar({ tipo: 'erro', mensagem: r && r.message ? `${r.name ?? 'Error'}: ${r.message}` : `Promise rejeitada: ${formatar(e.reason)}` });
  });
  window.addEventListener('pagehide', () => enviar({ tipo: 'navegou' }));
  // Links para fora trocariam a prévia por outra página: só avisa.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    const href = a?.getAttribute('href') ?? '';
    if (a && !href.startsWith('#') && !href.startsWith('javascript:') && !e.defaultPrevented) {
      e.preventDefault();
      console.info(`[link] "${href}" não abre na prévia.`);
    }
  });

  // Proteção dos laços: mais de 1 s de código síncrono num laço = provável laço infinito.
  let voltas = 0, inicio = 0, medindo = false;
  w.__guarda = (linha: number) => {
    if ((++voltas & 1023) !== 0) return true;
    const agora = performance.now();
    if (!medindo) { medindo = true; inicio = agora; setTimeoutOriginal(() => { medindo = false; }, 0); }
    else if (agora - inicio > 1000) {
      const erro = new Error(`Laço infinito? O laço da linha ${linha} rodou por mais de 1 s sem parar e foi interrompido.`) as Error & { linhaGuarda: number };
      erro.linhaGuarda = linha;
      throw erro;
    }
    return true;
  };

  // Timers e fetch pendentes (para saber quando a página "terminou").
  let pendentes = 0;
  const intervalos = new Set<number>();
  w.setTimeout = ((f: TimerHandler, ms?: number, ...a: unknown[]) => {
    pendentes++;
    return setTimeoutOriginal(() => { pendentes--; if (typeof f === 'function') (f as (...x: unknown[]) => void)(...a); }, ms);
  }) as typeof setTimeout;
  const setIntervalOriginal = window.setInterval.bind(window);
  const clearIntervalOriginal = window.clearInterval.bind(window);
  w.setInterval = ((f: TimerHandler, ms?: number, ...a: unknown[]) => {
    const id = setIntervalOriginal(f, ms, ...a);
    intervalos.add(id);
    return id;
  }) as typeof setInterval;
  w.clearInterval = (id?: number) => { if (id !== undefined) intervalos.delete(id); clearIntervalOriginal(id); };
  (0, eval)(`(${cfg.api})`)(window);
  const fetchSimulado = window.fetch;
  w.fetch = (...a: Parameters<typeof fetch>) => {
    pendentes++;
    return fetchSimulado(...a).finally(() => { pendentes--; });
  };

  const carregou = new Promise<void>((r) => {
    if (document.readyState === 'complete') r(); else window.addEventListener('load', () => r());
  });
  const esperar = (ms = 0) => new Promise<void>((r) => setTimeoutOriginal(r, ms));
  const calmo = async (limite: number) => {
    const t0 = performance.now();
    await esperar(0);
    while ((pendentes > 0 || intervalos.size > 0) && performance.now() - t0 < limite) await esperar(10);
  };

  if (cfg.verificacao === null) {
    void carregou.then(() => calmo(1500)).then(() => enviar({ tipo: 'pronto' }));
    return;
  }

  // ---- verificação (teste de DOM) ----
  class Falha extends Error {}
  const afirmar = (condicao: unknown, mensagem: string) => { if (!condicao) throw new Falha(mensagem); };
  const $ = (sel: string) => document.querySelector(sel);
  const $$ = (sel: string) => [...document.querySelectorAll(sel)];
  const el = (alvo: string | Element): Element => {
    if (typeof alvo !== 'string') return alvo;
    const e = document.querySelector(alvo);
    if (!e) throw new Falha(`Não encontrei nenhum elemento "${alvo}" na página.`);
    return e;
  };
  const texto = (alvo: string | Element) => (el(alvo).textContent ?? '').replace(/\s+/g, ' ').trim();
  const estilo = (alvo: string | Element, prop: string) => getComputedStyle(el(alvo)).getPropertyValue(prop).trim();
  const clicar = async (alvo: string | Element) => { (el(alvo) as HTMLElement).click(); await esperar(0); };
  const digitar = async (alvo: string | Element, valor: string) => {
    const campo = el(alvo) as HTMLInputElement;
    campo.focus();
    campo.value = valor;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    await esperar(0);
  };
  const tecla = async (alvo: string | Element, key: string) => {
    const e = el(alvo);
    for (const tipo of ['keydown', 'keyup']) e.dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true }));
    await esperar(0);
  };
  const enviarForm = async (alvo: string | Element) => {
    const f = el(alvo) as HTMLFormElement;
    afirmar(f instanceof HTMLFormElement, `"${String(alvo)}" não é um <form>.`);
    f.requestSubmit();
    await esperar(0);
  };
  const esperarAte = async (cond: () => unknown, mensagem = 'A página não ficou como o esperado a tempo.', ms = 2000) => {
    const t0 = performance.now();
    while (!cond()) {
      if (performance.now() - t0 > ms) throw new Falha(mensagem);
      await esperar(20);
    }
  };
  const ajudantes = {
    $, $$, afirmar, texto, estilo, clicar, digitar, tecla, enviar: enviarForm, esperar, esperarAte,
    saida: () => saida.join('\n'), calmo: () => calmo(2000),
  };
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (...x: unknown[]) => Promise<unknown>;
  void carregou.then(async () => {
    await esperar(0);
    try {
      const teste = new AsyncFunction(...Object.keys(ajudantes), cfg.verificacao!);
      await teste(...Object.values(ajudantes));
      enviar({ tipo: 'fim', ok: true });
    } catch (e) {
      const m = e instanceof Falha ? e.message : `O teste não conseguiu rodar: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`;
      enviar({ tipo: 'fim', ok: false, mensagem: m });
    }
  });
}

/**
 * API REST simulada, instalada em `fetch` (iframe e worker do JavaScript). AUTOCONTIDA (vira texto).
 * Rotas em /api/…: tarefas (CRUD), usuarios (leitura), lento (demora 1 s) e erro (500). Demora ~80 ms.
 * Outras URLs vão para o fetch de verdade (que no iframe isolado e offline costuma falhar).
 */
export function apiSimulada(alvo: typeof globalThis): void {
  const fetchReal = alvo.fetch?.bind(alvo);
  const tarefas = [
    { id: 1, titulo: 'Estudar HTML', feita: true },
    { id: 2, titulo: 'Praticar CSS', feita: false },
    { id: 3, titulo: 'Aprender fetch', feita: false },
  ];
  const usuarios = [
    { id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', cidade: 'São Carlos' },
    { id: 2, nome: 'Bruno Lima', email: 'bruno@exemplo.com', cidade: 'Araraquara' },
    { id: 3, nome: 'Carla Dias', email: 'carla@exemplo.com', cidade: 'Campinas' },
  ];
  let proximoId = 4;
  const json = (corpo: unknown, status = 200) =>
    new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
  const atraso = (ms: number) => new Promise((r) => setTimeout(r, ms));
  alvo.fetch = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url, 'http://local.test/');
    if (!url.pathname.startsWith('/api/')) {
      if (!fetchReal) throw new TypeError('Failed to fetch');
      return fetchReal(entrada, init);
    }
    const metodo = (init?.method ?? (entrada instanceof Request ? entrada.method : 'GET')).toUpperCase();
    let corpo: Record<string, unknown> = {};
    if (init?.body) { try { corpo = JSON.parse(String(init.body)); } catch { return json({ erro: 'corpo não é JSON válido' }, 400); } }
    const [, , recurso, idTexto] = url.pathname.split('/');
    await atraso(recurso === 'lento' ? 1000 : 80);
    if (recurso === 'erro') return json({ erro: 'erro interno do servidor (simulado)' }, 500);
    if (recurso === 'lento') return json({ mensagem: 'demorei, mas cheguei' });
    if (recurso === 'usuarios') {
      if (metodo !== 'GET') return json({ erro: 'método não permitido' }, 405);
      if (!idTexto) return json(usuarios);
      const u = usuarios.find((x) => x.id === Number(idTexto));
      return u ? json(u) : json({ erro: 'usuário não encontrado' }, 404);
    }
    if (recurso === 'tarefas') {
      if (!idTexto) {
        if (metodo === 'GET') {
          const feita = url.searchParams.get('feita');
          return json(feita === null ? tarefas : tarefas.filter((t) => String(t.feita) === feita));
        }
        if (metodo === 'POST') {
          if (typeof corpo.titulo !== 'string' || !corpo.titulo.trim()) return json({ erro: 'o campo "titulo" é obrigatório' }, 400);
          const t = { id: proximoId++, titulo: corpo.titulo.trim(), feita: Boolean(corpo.feita) };
          tarefas.push(t);
          return json(t, 201);
        }
        return json({ erro: 'método não permitido' }, 405);
      }
      const i = tarefas.findIndex((x) => x.id === Number(idTexto));
      if (i < 0) return json({ erro: 'tarefa não encontrada' }, 404);
      if (metodo === 'GET') return json(tarefas[i]);
      if (metodo === 'PUT' || metodo === 'PATCH') { Object.assign(tarefas[i]!, corpo, { id: tarefas[i]!.id }); return json(tarefas[i]); }
      if (metodo === 'DELETE') { tarefas.splice(i, 1); return new Response(null, { status: 204 }); }
      return json({ erro: 'método não permitido' }, 405);
    }
    return json({ erro: `rota ${url.pathname} não existe` }, 404);
  };
}

// ---------- na página ----------

/**
 * Roda um srcdoc num iframe isolado e escondido e junta o que ele mandar até "pronto"/"fim" ou o tempo
 * acabar. AUTOCONTIDA: o validador a roda no Chrome com page.evaluate.
 */
export function rodarNoIframe(a: { doc: string; canal: string; tempoMs: number; largura?: number }): Promise<ResultadoIframe> {
  return new Promise((resolve) => {
    const f = document.createElement('iframe');
    // allow-forms: sem ele o evento submit nem dispara. Sem allow-same-origin: o código não alcança a página.
    f.setAttribute('sandbox', 'allow-scripts allow-forms');
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.style.cssText = `position:fixed;left:-10000px;top:0;width:${a.largura ?? 800}px;height:600px;border:0;`;
    const r: ResultadoIframe = { status: 'ok', console: [], erros: [], timeMs: 0 };
    const t0 = performance.now();
    let timer = 0;
    const fim = (status: ResultadoIframe['status']) => {
      clearTimeout(timer);
      window.removeEventListener('message', ouvir);
      f.remove();
      resolve({ ...r, status, timeMs: Math.round(performance.now() - t0) });
    };
    const ouvir = (e: MessageEvent) => {
      const m = e.data as { canal?: string; tipo?: string; [k: string]: unknown };
      if (e.source !== f.contentWindow || m?.canal !== a.canal) return;
      if (m.tipo === 'console') r.console.push({ nivel: String(m.nivel), texto: String(m.texto) });
      else if (m.tipo === 'erro') r.erros.push({ mensagem: String(m.mensagem), ...(typeof m.linha === 'number' ? { linha: m.linha } : {}) });
      else if (m.tipo === 'navegou') fim('navegou');
      else if (m.tipo === 'pronto') fim('ok');
      else if (m.tipo === 'fim') { r.fim = { ok: Boolean(m.ok), ...(m.mensagem ? { mensagem: String(m.mensagem) } : {}) }; fim('ok'); }
    };
    window.addEventListener('message', ouvir);
    timer = window.setTimeout(() => fim('timeout'), a.tempoMs);
    f.srcdoc = a.doc;
    document.body.appendChild(f);
  });
}

/**
 * Execução de um HTML como "programa": console.log/info é a saída, avisos e erros vão para stderr.
 * Erros com linha viram diagnósticos (sublinhados no editor).
 */
export function resultadoDoIframe(r: ResultadoIframe, explicar: (m: string) => string | null = () => null): RunResult {
  const linhas = (niveis: string[]) => r.console.filter((c) => niveis.includes(c.nivel)).map((c) => `${c.texto}\n`).join('');
  const stdout = linhas(['log', 'info']);
  let stderr = linhas(['warn', 'error']);
  const diagnostics: Diagnostic[] = [];
  for (const e of r.erros) {
    const ex = explicar(e.mensagem);
    stderr += `${e.mensagem}${e.linha ? ` (linha ${e.linha})` : ''}\n${ex ? `→ ${ex}\n` : ''}`;
    if (e.linha) diagnostics.push({ line: e.linha, col: 1, severity: 'error', message: e.mensagem });
  }
  if (r.status === 'navegou') stderr += 'A página tentou ir para outro endereço (um formulário foi enviado sem event.preventDefault()?).\n';
  if (r.status === 'timeout') stderr += 'A página não terminou de carregar a tempo.\n';
  const status: RunResult['status'] = r.status === 'timeout' ? 'timeout' : r.erros.length || r.status === 'navegou' ? 'runtime_error' : 'ok';
  return { status, stdout, stderr: stderr.trimEnd(), timeMs: r.timeMs, ...(diagnostics.length ? { diagnostics } : {}) };
}
