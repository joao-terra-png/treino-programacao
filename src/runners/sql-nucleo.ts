// SQL no SQLite do sql.js. Sem DOM: o worker (sql.worker.ts) e o validador no Node usam este mesmo código.
// O código roda comando por comando: cada SELECT vira uma tabela (em texto no stdout e em `tabelas`, que a
// correção compara) e INSERT/UPDATE/DELETE dizem quantas linhas mudaram.
// Linhas que começam com "." são comandos do terminal, como no sqlite3: .banco nome, .tabelas, .esquema [tabela].
// A "entrada" (stdin) é a preparação: roda antes, em silêncio (os exercícios mandam ".banco loja" e variações).
import type { Diagnostic, RunResult } from './types.ts';

/** Mesma versão do pacote npm (um teste confere): o JS vem do pacote e o .wasm do jsDelivr. */
export const SQLJS_VERSION = '1.17.0';

export type TabelaSql = NonNullable<RunResult['tabelas']>[number];
export type ValorSql = TabelaSql['linhas'][number][number];

// Só o que usamos do sql.js (o pacote não traz tipos).
interface Comando { getColumnNames(): string[]; step(): boolean; get(): ValorSql[]; getSQL(): string }
interface Iterador { next(): IteratorResult<Comando>; getRemainingSQL(): string }
interface Banco { exec(sql: string): unknown; iterateStatements(sql: string): Iterador; getRowsModified(): number; close(): void }
export interface SqlJs { Database: new () => Banco }

/** Texto SQL de um banco de exemplo (content/bancos/<nome>.sql), ou undefined se não existe. */
export type LerBanco = (nome: string) => Promise<string | undefined>;

/** Linhas guardadas por tabela (a correção compara todas; o texto mostra até MOSTRAR). */
const MAX_LINHAS = 5000;
const MOSTRAR = 100;

const texto = (v: ValorSql): string =>
  v === null ? 'NULL'
    : v instanceof Uint8Array ? `<blob de ${v.length} bytes>`
      // 15 algarismos, como o sqlite3 (0.1 + 0.2 aparece como 0.3).
      : typeof v === 'number' && !Number.isInteger(v) ? String(Number(v.toPrecision(15))) : String(v);

/** Tabela com bordas (como o ".mode box" do sqlite3), números à direita, e a contagem de linhas. */
export function formatarTabela(t: TabelaSql): string {
  const celulas = t.linhas.slice(0, MOSTRAR).map((l) => l.map(texto));
  const larg = t.colunas.map((c, j) => Math.max([...c].length, ...celulas.map((l) => [...l[j]!].length)));
  const borda = (e: string, m: string, d: string) => e + larg.map((w) => '─'.repeat(w + 2)).join(m) + d;
  const linha = (vals: string[], dir: boolean[]) =>
    '│' + vals.map((v, j) => ` ${dir[j] ? v.padStart(larg[j]!) : v.padEnd(larg[j]!)} `).join('│') + '│';
  const numerica = t.colunas.map((_, j) => t.linhas.length > 0 && t.linhas.every((l) => typeof l[j] === 'number' || l[j] === null));
  const partes = [borda('┌', '┬', '┐'), linha(t.colunas, t.colunas.map(() => false)), borda('├', '┼', '┤')];
  for (const l of celulas) partes.push(linha(l, numerica));
  partes.push(borda('└', '┴', '┘'));
  const n = t.linhas.length;
  if (n > MOSTRAR) partes.push(`… e mais ${n - MOSTRAR} linhas`);
  partes.push(n === 0 ? '(nenhuma linha)' : n === 1 ? '(1 linha)' : `(${n} linhas)`);
  return partes.join('\n') + '\n';
}

/** Primeira palavra-chave do comando (sem comentários), para a mensagem depois de INSERT/CREATE… */
function verbo(sql: string): string {
  return sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ').trim().split(/\s+/).slice(0, 2).join(' ').toUpperCase();
}

function mensagemSemTabela(sql: string, alteradas: number): string {
  const v = verbo(sql);
  const n = (s: string, p: string) => `${alteradas} ${alteradas === 1 ? s : p}`;
  if (v.startsWith('INSERT') || v.startsWith('REPLACE')) return `${n('linha inserida', 'linhas inseridas')}.\n`;
  if (v.startsWith('UPDATE')) return `${n('linha alterada', 'linhas alteradas')}.\n`;
  if (v.startsWith('DELETE')) return `${n('linha apagada', 'linhas apagadas')}.\n`;
  if (v === 'CREATE TABLE') return 'Tabela criada.\n';
  if (v === 'DROP TABLE') return 'Tabela apagada.\n';
  if (v === 'ALTER TABLE') return 'Tabela alterada.\n';
  if (/^CREATE (UNIQUE )?INDEX/.test(v) || v === 'CREATE UNIQUE') return 'Índice criado.\n';
  if (v === 'CREATE VIEW') return 'Visão criada.\n';
  return '';
}

const linhaDe = (s: string, pos: number) => s.slice(0, pos).split('\n').length;

/** Explicação em português para os erros mais comuns do SQLite. */
export function explicarErroSql(mensagem: string): string | null {
  const regras: [RegExp, (m: RegExpExecArray) => string][] = [
    [/no such table: (\S+)/, (m) => `A tabela "${m[1]}" não existe: confira o nome (o comando .tabelas lista as tabelas do banco).`],
    [/no such column: (\S+)/, (m) => `A coluna "${m[1]}" não existe: confira o nome e de qual tabela ela é (.esquema mostra as colunas). Texto vai entre aspas simples: 'Ana'.`],
    [/ambiguous column name: (\S+)/, (m) => `Mais de uma tabela tem a coluna "${m[1]}": diga de qual é, como em clientes.${m[1]}.`],
    [/incomplete input/, () => 'O comando terminou no meio: falta fechar um parêntese ou uma aspa?'],
    [/near "([^"]*)": syntax error/, (m) => `Erro de sintaxe perto de "${m[1]}": confira vírgulas, parênteses, aspas e a ordem das cláusulas (SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT).`],
    [/misuse of aggregate/, () => 'Funções como COUNT, SUM e AVG não podem ir no WHERE: para filtrar grupos, use HAVING.'],
    [/UNIQUE constraint failed: (\S+)/, (m) => `Já existe uma linha com esse valor em ${m[1]} (a coluna não aceita repetidos).`],
    [/NOT NULL constraint failed: (\S+)/, (m) => `${m[1]} não pode ficar vazio (NOT NULL): dê um valor para essa coluna.`],
    [/FOREIGN KEY constraint failed/, () => 'A chave estrangeira aponta para uma linha que não existe (ou você tentou apagar uma linha que outra tabela ainda usa).'],
    [/CHECK constraint failed: (.+)/, (m) => `O valor não passou na regra CHECK (${m[1]}).`],
    [/table (\S+) already exists/, (m) => `A tabela ${m[1]} já existe (use outro nome, ou DROP TABLE antes).`],
    [/(\d+) values for (\d+) columns/, (m) => `Você deu ${m[1]} valores para ${m[2]} colunas: as listas do INSERT precisam ter o mesmo tamanho.`],
    [/has no column named (\S+)/, (m) => `A tabela não tem a coluna "${m[1]}".`],
    [/GROUP BY term|must appear in the GROUP BY/, () => 'Com GROUP BY, o SELECT só pode ter as colunas do agrupamento e funções de agregação.'],
  ];
  for (const [re, f] of regras) { const m = re.exec(mensagem); if (m) return f(m); }
  return null;
}

interface Falha { status: 'compile_error' | 'runtime_error'; mensagem: string; linha: number }

/**
 * Roda o código no banco: SQL e comandos de ponto (".banco loja"). Para no primeiro erro.
 * `silencioso` (preparação): nada vai para a saída.
 */
async function rodar(db: Banco, codigo: string, lerBanco: LerBanco, saida: { texto: string; tabelas: TabelaSql[] } | null): Promise<Falha | null> {
  const linhas = codigo.split('\n');
  let i = 0;
  while (i < linhas.length) {
    const l = linhas[i]!.trim();
    if (l.startsWith('.')) {
      const [cmd, arg] = l.split(/\s+/);
      if (cmd === '.banco' || cmd === '.open') {
        const sql = arg ? await lerBanco(arg) : undefined;
        if (sql === undefined) return { status: 'runtime_error', mensagem: `Banco "${arg ?? ''}" não existe.`, linha: i + 1 };
        db.exec(sql);
      } else if (cmd === '.tabelas' || cmd === '.tables' || cmd === '.esquema' || cmd === '.schema') {
        const lista = cmd === '.tabelas' || cmd === '.tables';
        const filtro = arg ? ` AND tbl_name = '${arg.replace(/'/g, "''")}'` : '';
        if (saida) {
          const r = db.exec(lista
            ? "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            : `SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'${filtro} ORDER BY type DESC, name`) as { values: ValorSql[][] }[];
          const valores = (r[0]?.values ?? []).map((v) => String(v[0]));
          saida.texto += (valores.length ? valores.join(lista ? '  ' : ';\n') + (lista ? '' : ';') : '(nada)') + '\n';
        }
      } else {
        return { status: 'compile_error', mensagem: `Comando "${cmd}" desconhecido (use .banco nome, .tabelas ou .esquema).`, linha: i + 1 };
      }
      i++;
      continue;
    }
    // Um trecho de SQL vai até a próxima linha de comando de ponto.
    let j = i;
    while (j < linhas.length && !linhas[j]!.trim().startsWith('.')) j++;
    const sql = linhas.slice(i, j).join('\n');
    const it = db.iterateStatements(sql);
    for (;;) {
      const resto = it.getRemainingSQL();
      // Linha do comando: a primeira linha com texto depois do que já rodou.
      const inicio = sql.length - resto.length + (resto.length - resto.trimStart().length);
      const linha = i + linhaDe(sql, inicio);
      let r: IteratorResult<Comando>;
      try { r = it.next(); } catch (e) { return { status: 'compile_error', mensagem: (e as Error).message, linha }; }
      if (r.done) break;
      const st = r.value;
      try {
        const colunas = st.getColumnNames();
        const tabela: TabelaSql = { colunas, linhas: [] };
        while (st.step()) if (tabela.linhas.length < MAX_LINHAS) tabela.linhas.push(st.get());
        if (!saida) continue;
        if (colunas.length) { saida.tabelas.push(tabela); saida.texto += formatarTabela(tabela); }
        else saida.texto += mensagemSemTabela(st.getSQL(), db.getRowsModified());
      } catch (e) {
        return { status: 'runtime_error', mensagem: (e as Error).message, linha };
      }
    }
    i = j;
  }
  return null;
}

/** RunResult com as tabelas de cada SELECT (a correção compara a última). */
export type ResultadoSql = RunResult & { tabelas: TabelaSql[] };

export async function executarSql(SQL: SqlJs, codigo: string, entrada: string, lerBanco: LerBanco): Promise<ResultadoSql> {
  const db = new SQL.Database();
  const t0 = performance.now();
  try {
    db.exec('PRAGMA foreign_keys = ON;');
    const prep = await rodar(db, entrada, lerBanco, null);
    if (prep) return { status: 'runtime_error', stdout: '', stderr: `Erro ao preparar o banco: ${prep.mensagem}`, timeMs: 0, tabelas: [] };
    const saida = { texto: '', tabelas: [] as TabelaSql[] };
    const falha = await rodar(db, codigo, lerBanco, saida);
    const timeMs = Math.round(performance.now() - t0);
    if (!falha) return { status: 'ok', stdout: saida.texto, stderr: '', timeMs, tabelas: saida.tabelas };
    const explicacao = explicarErroSql(falha.mensagem);
    const diag: Diagnostic = { line: falha.linha, col: 1, severity: 'error', message: falha.mensagem };
    return {
      status: falha.status, stdout: saida.texto, timeMs, tabelas: saida.tabelas, diagnostics: [diag],
      stderr: `Erro na linha ${falha.linha}: ${falha.mensagem}${explicacao ? `\n→ ${explicacao}` : ''}`,
    };
  } finally {
    db.close();
  }
}

// ---------- comparação dos resultados (correção "sql") ----------

const chave = (v: ValorSql) => (v === null ? '\0' : typeof v === 'number' ? String(Number(v.toPrecision(12))) : texto(v));
const chaveLinha = (l: ValorSql[]) => l.map(chave).join('\u0001');
const mostrarLinha = (l: ValorSql[]) => `(${l.map(texto).join(', ')})`;

/**
 * null quando as tabelas são iguais; senão, a explicação para o aluno. Os nomes das colunas não contam (só a
 * quantidade e os valores); a ordem das linhas só conta quando `ordenado` (a solução tem ORDER BY).
 */
export function compararTabelas(esperada: TabelaSql, obtida: TabelaSql, ordenado: boolean): string | null {
  const ne = esperada.colunas.length, no = obtida.colunas.length;
  if (ne !== no) return `Esperava ${ne} coluna${ne > 1 ? 's' : ''} (${esperada.colunas.join(', ')}), mas sua consulta devolveu ${no} (${obtida.colunas.join(', ')}).`;
  const le = esperada.linhas.length, lo = obtida.linhas.length;
  const ke = esperada.linhas.map(chaveLinha), ko = obtida.linhas.map(chaveLinha);
  if (ordenado && ke.every((k, i) => k === ko[i]) && le === lo) return null;
  const se = [...ke].sort(), so = [...ko].sort();
  const mesmas = le === lo && se.every((k, i) => k === so[i]);
  if (mesmas) return ordenado ? 'As linhas estão certas, mas a ordem não: confira o ORDER BY (coluna e ASC/DESC).' : null;
  if (le !== lo) return `Esperava ${le} linha${le === 1 ? '' : 's'}, mas vieram ${lo}. Confira os filtros (WHERE, JOIN, HAVING).`;
  // Mesma quantidade: mostra a primeira linha esperada que não apareceu.
  const sobra = new Map<string, number>();
  for (const k of ko) sobra.set(k, (sobra.get(k) ?? 0) + 1);
  const i = ke.findIndex((k) => { const n = sobra.get(k) ?? 0; if (n) sobra.set(k, n - 1); return !n; });
  return `A linha ${mostrarLinha(esperada.linhas[i]!)} era esperada e não apareceu no seu resultado.`;
}
