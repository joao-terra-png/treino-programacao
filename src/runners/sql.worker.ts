/// <reference lib="webworker" />
// Runner de SQL: SQLite do sql.js. O JS vem do pacote (pequeno, entra no pedaço deste worker) e o .wasm
// (≈ 700 KB) do jsDelivr com a versão na URL, guardado pelo service worker com cache primeiro (decisão 1).
// Os bancos de exemplo (content/bancos/*.sql) viram pedaços separados, baixados só quando usados.
import iniciarSqlJs from 'sql.js';
import { post, serve } from './worker-utils';
import { executarSql, SQLJS_VERSION, type SqlJs } from './sql-nucleo.ts';

const bancos = import.meta.glob<string>('/content/bancos/*.sql', { query: '?raw', import: 'default' });
const lerBanco = async (nome: string) => bancos[`/content/bancos/${nome}.sql`]?.();

let SQL: SqlJs;

serve({
  async init() {
    post({ type: 'progress', progress: { message: 'Baixando o SQLite…' } });
    SQL = await iniciarSqlJs({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/sql.js@${SQLJS_VERSION}/dist/${f}` });
  },
  async run({ id, code, stdin }) {
    post({ type: 'running', id });
    post({ type: 'result', id, result: await executarSql(SQL, code, stdin, lerBanco) });
  },
});
