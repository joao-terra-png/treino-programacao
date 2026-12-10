// Express simulado para o back-end da trilha Web (o GitHub Pages não roda servidor). O código do aluno é o mesmo
// de um servidor de verdade (import express from 'express'; app.get(...); app.listen(3000)); aqui o listen não
// abre porta: ele lê as requisições da entrada (uma por linha) e imprime cada resposta.
//
//   GET /tarefas?feitas=1                 ← MÉTODO caminho
//   POST /tarefas {"titulo": "Estudar"}   ← o resto da linha é o corpo (JSON)
//     Authorization: Bearer abc123        ← linhas recuadas são cabeçalhos da requisição de cima
//
// Saída: "POST /tarefas → 201 {"id":1,"titulo":"Estudar"}". Cobre o que a teoria usa: rotas com :parâmetros,
// req.query/body/headers, res.status/json/send/sendStatus/end/set, app.use (middleware, com ou sem caminho),
// express.json(), next(erro) e middleware de erro (4 argumentos), handlers async e o 404 padrão.
// moduloExpress é AUTOCONTIDA (vira texto com String(fn)): roda no worker de JS e no Chrome do validador.
/* eslint-disable @typescript-eslint/no-explicit-any */

export function moduloExpress(): unknown {
  const TEXTO: Record<number, string> = {
    200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden',
    404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 422: 'Unprocessable Entity', 500: 'Internal Server Error',
  };
  interface Camada { metodo: string | null; re: RegExp; nomes: string[]; fn: (...a: any[]) => any }

  // "/tarefas/:id" → /^\/tarefas\/([^/]+)\/?$/; no app.use o caminho é prefixo ("/api" casa com "/api/x").
  function compilar(caminho: string, prefixo: boolean) {
    const nomes: string[] = [];
    const corpo = caminho.replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/:(\w+)/g, (_m, n: string) => { nomes.push(n); return '([^/]+)'; });
    return { re: new RegExp(`^${corpo}${prefixo ? '(?:/.*)?' : '/?'}$`, 'i'), nomes };
  }

  function express() {
    const pilha: Camada[] = [];
    let ouvindo = false;
    const registrar = (metodo: string | null) => (caminho: unknown, ...fns: any[]) => {
      if (typeof caminho !== 'string') { fns.unshift(caminho); caminho = '/'; }
      const { re, nomes } = compilar(caminho as string, metodo === null);
      for (const fn of fns.flat()) {
        if (typeof fn !== 'function') throw new TypeError(`app.${metodo?.toLowerCase() ?? 'use'}() precisa de uma função (recebeu ${typeof fn})`);
        pilha.push({ metodo, re, nomes, fn });
      }
      return app;
    };

    async function atender(metodo: string, url: string, corpo: string, headers: Record<string, string>) {
      const [path = '/', busca = ''] = url.split('?');
      const req: any = {
        method: metodo, url, originalUrl: url, path, params: {}, headers, body: undefined, _corpo: corpo,
        query: Object.fromEntries(new URLSearchParams(busca)),
        get: (n: string) => headers[n.toLowerCase()],
        header: (n: string) => headers[n.toLowerCase()],
      };
      let fim!: (corpo: string) => void;
      const terminou = new Promise<string>((r) => { fim = r; });
      const res: any = {
        statusCode: 200, headersSent: false, _headers: {} as Record<string, string>,
        status(n: number) { res.statusCode = n; return res; },
        set(n: string, v: string) { res._headers[n.toLowerCase()] = String(v); return res; },
        header(n: string, v: string) { return res.set(n, v); },
        get(n: string) { return res._headers[n.toLowerCase()]; },
        send(c?: unknown) {
          if (res.headersSent) throw new Error('Cannot set headers after they are sent to the client (a resposta já foi enviada: faltou um return?)');
          res.headersSent = true;
          fim(c === undefined || c === null ? '' : typeof c === 'object' ? JSON.stringify(c) : String(c));
          return res;
        },
        json(o: unknown) { return res.send(JSON.stringify(o) ?? ''); },
        sendStatus(n: number) { res.statusCode = n; return res.send(TEXTO[n] ?? String(n)); },
        end(c?: unknown) { return res.send(c ?? ''); },
      };

      let i = 0;
      const proximo = (erro?: unknown): void => {
        if (res.headersSent) { if (erro !== undefined) console.error(String(erro)); return; }
        while (i < pilha.length) {
          const c = pilha[i++]!;
          if (c.metodo && c.metodo !== req.method) continue;
          const m = c.re.exec(req.path);
          if (!m || (erro !== undefined) !== (c.fn.length === 4)) continue;
          try {
            req.params = Object.fromEntries(c.nomes.map((n, k) => [n, decodeURIComponent(m[k + 1]!)]));
            const r = erro !== undefined ? c.fn(erro, req, res, proximo) : c.fn(req, res, proximo);
            // Handler async que falhou: como no Express 5, vira next(erro).
            if (r && typeof r.then === 'function') r.then(undefined, (e: unknown) => proximo(e ?? new Error('Promise rejeitada')));
          } catch (e) {
            proximo(e);
          }
          return;
        }
        if (erro === undefined) { res.status(404).send(`Cannot ${req.method} ${req.path}`); return; }
        // Handler padrão de erro: registra no servidor (stderr) e responde 500 (ou o status do erro).
        const e = erro as { status?: number; statusCode?: number };
        console.error(erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro));
        const status = e?.status ?? e?.statusCode ?? 500;
        res.status(status).send(TEXTO[status] ?? 'Erro');
      };
      proximo();
      let relogio: ReturnType<typeof setTimeout> | undefined;
      const prazo = new Promise<null>((r) => { relogio = setTimeout(() => r(null), 1000); });
      const resposta = await Promise.race([terminou, prazo]);
      clearTimeout(relogio);
      console.log(resposta === null
        ? `${metodo} ${url} → (sem resposta: nenhum handler chamou res.send, res.json ou res.end)`
        : `${metodo} ${url} → ${res.statusCode}${resposta ? ` ${resposta}` : ''}`);
    }

    async function processar() {
      const pedidos: { metodo: string; url: string; corpo: string; headers: Record<string, string> }[] = [];
      const ler = (globalThis as any).prompt as () => string | null;
      for (let l = ler(); l !== null; l = ler()) {
        if (!l.trim() || l.trim().startsWith('#')) continue;
        const ultimo = pedidos[pedidos.length - 1];
        if (/^\s/.test(l) && ultimo) {
          const k = l.indexOf(':');
          if (k > 0) ultimo.headers[l.slice(0, k).trim().toLowerCase()] = l.slice(k + 1).trim();
          continue;
        }
        const m = /^(\w+)\s+(\S+)(?:\s+(.*))?$/.exec(l.trim());
        if (!m) { console.error(`Requisição inválida: "${l.trim()}" (use MÉTODO /caminho e, se quiser, o corpo)`); continue; }
        pedidos.push({ metodo: m[1]!.toUpperCase(), url: m[2]!, corpo: m[3] ?? '', headers: m[3] ? { 'content-type': 'application/json' } : {} });
      }
      for (const p of pedidos) await atender(p.metodo, p.url, p.corpo, p.headers);
    }

    const app: any = {
      get: registrar('GET'), post: registrar('POST'), put: registrar('PUT'), patch: registrar('PATCH'),
      delete: registrar('DELETE'), use: registrar(null),
      listen(porta?: unknown, aviso?: () => void) {
        const cb = typeof porta === 'function' ? porta as () => void : aviso;
        // Como no Node: o servidor "sobe" depois que o arquivo inteiro rodou (rotas depois do listen também valem).
        if (!ouvindo) setTimeout(() => { cb?.(); void processar(); }, 0);
        ouvindo = true;
        return { close() {} };
      },
    };
    return app;
  }

  express.json = () => function json(req: any, _res: unknown, next: (e?: unknown) => void) {
    if (req._corpo && /json/i.test(req.get('content-type') ?? '')) {
      try { req.body = JSON.parse(req._corpo); } catch (e) {
        return next(Object.assign(new SyntaxError(`O corpo não é um JSON válido (${(e as Error).message})`), { status: 400 }));
      }
    }
    next();
  };
  return express;
}

/** O código usa o Express (a entrada são requisições e a saída, as respostas). */
export const usaExpress = (codigo: string) => /from\s*['"]express['"]/.test(codigo);

/** O módulo "express" que o runner de JavaScript oferece ao código do aluno. */
export const BIBLIOTECAS: Record<string, string> = { express: `export default (${String(moduloExpress)})();` };
