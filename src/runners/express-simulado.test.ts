import { afterEach, describe, expect, it, vi } from 'vitest';
import { moduloExpress } from './express-simulado';

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any;

/** Monta o app, "sobe" o servidor com as requisições da entrada e devolve o que foi impresso. */
async function servidor(montar: (app: any, express: any) => void, entrada: string, esperaMs = 30): Promise<{ out: string; err: string }> {
  const express = moduloExpress() as any;
  const linhas = entrada.split('\n');
  g.prompt = () => (linhas.length ? linhas.shift() : null);
  let out = '', err = '';
  vi.spyOn(console, 'log').mockImplementation((...x) => { out += `${x.join(' ')}\n`; });
  vi.spyOn(console, 'error').mockImplementation((...x) => { err += `${x.join(' ')}\n`; });
  const app = express();
  montar(app, express);
  app.listen(3000);
  await new Promise((r) => setTimeout(r, esperaMs));
  return { out, err };
}

afterEach(() => { vi.restoreAllMocks(); delete g.prompt; });

describe('Express simulado', () => {
  it('rotas, parâmetros, query, corpo JSON e status', async () => {
    const { out } = await servidor((app, express) => {
      const tarefas: { id: number; titulo: string }[] = [];
      app.use(express.json());
      app.get('/tarefas', (req: any, res: any) => res.json(req.query.q ? tarefas.filter((t) => t.titulo.includes(req.query.q)) : tarefas));
      app.post('/tarefas', (req: any, res: any) => { const t = { id: tarefas.length + 1, titulo: req.body.titulo }; tarefas.push(t); res.status(201).json(t); });
      app.get('/tarefas/:id', (req: any, res: any) => {
        const t = tarefas.find((x) => x.id === Number(req.params.id));
        if (!t) return res.status(404).json({ erro: 'não achei' });
        res.json(t);
      });
      app.delete('/tarefas/:id', (_req: any, res: any) => res.sendStatus(204));
    }, 'POST /tarefas {"titulo": "Estudar"}\n\n# comentário\nGET /tarefas?q=Est\nGET /tarefas/1\nGET /tarefas/9\nDELETE /tarefas/1\nGET /nada');
    expect(out).toBe([
      'POST /tarefas → 201 {"id":1,"titulo":"Estudar"}',
      'GET /tarefas?q=Est → 200 [{"id":1,"titulo":"Estudar"}]',
      'GET /tarefas/1 → 200 {"id":1,"titulo":"Estudar"}',
      'GET /tarefas/9 → 404 {"erro":"não achei"}',
      'DELETE /tarefas/1 → 204 No Content',
      'GET /nada → 404 Cannot GET /nada',
      '',
    ].join('\n'));
  });

  it('sem express.json() o corpo fica undefined; JSON inválido dá 400', async () => {
    const sem = await servidor((app) => app.post('/x', (req: any, res: any) => res.send(String(req.body))), 'POST /x {"a":1}');
    expect(sem.out).toBe('POST /x → 200 undefined\n');
    const ruim = await servidor((app, express) => { app.use(express.json()); app.post('/x', (_q: any, res: any) => res.end()); }, 'POST /x {a:1}');
    expect(ruim.out).toBe('POST /x → 400 Bad Request\n');
  });

  it('middleware com next, cabeçalhos, erro e handler de erro', async () => {
    const { out, err } = await servidor((app) => {
      app.use('/admin', (req: any, res: any, next: any) => (req.get('Authorization') === 'Bearer 123' ? next() : res.status(401).json({ erro: 'sem token' })));
      app.get('/admin/painel', (_req: any, res: any) => res.send('ok'));
      app.get('/quebra', () => { throw new Error('falhou'); });
      app.get('/async', async () => { throw new Error('async falhou'); });
      app.use((e: Error, _req: any, res: any, _next: any) => res.status(500).json({ erro: e.message }));
    }, 'GET /admin/painel\nGET /admin/painel\n  Authorization: Bearer 123\nGET /quebra\nGET /async');
    expect(out).toBe([
      'GET /admin/painel → 401 {"erro":"sem token"}',
      'GET /admin/painel → 200 ok',
      'GET /quebra → 500 {"erro":"falhou"}',
      'GET /async → 500 {"erro":"async falhou"}',
      '',
    ].join('\n'));
    expect(err).toBe('');
  });

  it('erro sem handler vira 500 com o erro no log; responder duas vezes também é erro', async () => {
    const { out, err } = await servidor((app) => {
      app.get('/a', () => { throw new TypeError('x is undefined'); });
      app.get('/b', (_req: any, res: any) => { res.send('1'); res.send('2'); });
    }, 'GET /a\nGET /b');
    expect(out).toBe('GET /a → 500 Internal Server Error\nGET /b → 200 1\n');
    expect(err).toMatch(/TypeError: x is undefined[\s\S]*Cannot set headers/);
  });

  it('handler que não responde', async () => {
    const { out } = await servidor((app) => app.get('/x', () => {}), 'GET /x', 1100);
    expect(out).toMatch(/GET \/x → \(sem resposta/);
  });
});
