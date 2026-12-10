import { beforeAll, describe, expect, it } from 'vitest';
import iniciarSqlJs from 'sql.js';
import { compararTabelas, executarSql, formatarTabela, SQLJS_VERSION, type SqlJs } from './sql-nucleo';

const pkg = Object.values(import.meta.glob<{ dependencies: Record<string, string> }>('/package.json', { eager: true, import: 'default' }))[0]!;

const BANCO = `
CREATE TABLE pessoas (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, idade INTEGER);
INSERT INTO pessoas VALUES (1, 'Ana', 30), (2, 'Bruno', 25), (3, 'Cátia', NULL);`;
const ler = async (n: string) => (n === 'teste' ? BANCO : undefined);

let SQL: SqlJs;
beforeAll(async () => { SQL = await iniciarSqlJs(); });
const rodar = (codigo: string, entrada = '.banco teste') => executarSql(SQL, codigo, entrada, ler);

describe('runner de SQL', () => {
  // O .wasm vem do jsDelivr nesta versão e o JS do pacote: têm de ser da mesma versão.
  it('a versão do .wasm é a do sql.js do package.json', () => {
    expect(pkg.dependencies['sql.js']).toBe(SQLJS_VERSION);
  });

  it('SELECT vira tabela com bordas e contagem', async () => {
    const r = await rodar('SELECT nome, idade FROM pessoas ORDER BY id;');
    expect(r.status).toBe('ok');
    expect(r.stdout).toBe([
      '┌───────┬───────┐',
      '│ nome  │ idade │',
      '├───────┼───────┤',
      '│ Ana   │    30 │',
      '│ Bruno │    25 │',
      '│ Cátia │  NULL │',
      '└───────┴───────┘',
      '(3 linhas)',
      '',
    ].join('\n'));
    expect(r.tabelas).toEqual([{ colunas: ['nome', 'idade'], linhas: [['Ana', 30], ['Bruno', 25], ['Cátia', null]] }]);
  });

  it('INSERT/UPDATE/DELETE dizem quantas linhas mudaram; a preparação não aparece', async () => {
    const r = await rodar("INSERT INTO pessoas (nome) VALUES ('Davi');\nUPDATE pessoas SET idade = idade + 1;\nDELETE FROM pessoas WHERE id > 2;");
    expect(r.stdout).toBe('1 linha inserida.\n4 linhas alteradas.\n2 linhas apagadas.\n');
  });

  it('erro de sintaxe e de execução com a linha e a explicação', async () => {
    const r = await rodar('SELECT 1;\n\nSELEC nome FROM pessoas;');
    expect(r.status).toBe('compile_error');
    expect(r.diagnostics?.[0]?.line).toBe(3);
    expect(r.stdout).toContain('(1 linha)');
    const s = await rodar('SELECT nome FROM pesoas;');
    expect(s.stderr).toMatch(/pesoas[\s\S]*→ A tabela "pesoas" não existe/);
    const u = await rodar("INSERT INTO pessoas VALUES (1, 'X', 1);");
    expect(u.status).toBe('runtime_error');
    expect(u.stderr).toContain('UNIQUE');
  });

  it('comandos de ponto: .tabelas, .esquema e banco inexistente', async () => {
    expect((await rodar('.tabelas')).stdout).toBe('pessoas\n');
    expect((await rodar('.esquema pessoas')).stdout).toContain('CREATE TABLE pessoas');
    expect((await rodar('SELECT 1;', '.banco nada')).stderr).toContain('Banco "nada" não existe');
    // Uma linha de ponto no meio separa os trechos de SQL; a linha do erro continua certa.
    const r = await rodar('.tabelas\nSELECT x;');
    expect(r.diagnostics?.[0]?.line).toBe(2);
  });

  it('números com 15 algarismos, como o sqlite3', () => {
    expect(formatarTabela({ colunas: ['x'], linhas: [[0.1 + 0.2]] })).toContain('│ 0.3 │');
  });
});

describe('compararTabelas', () => {
  const t = (linhas: (string | number | null)[][], colunas = ['a', 'b']) => ({ colunas, linhas });
  it('ignora os nomes das colunas e a ordem quando não há ORDER BY', () => {
    expect(compararTabelas(t([[1, 'x'], [2, 'y']]), t([[2, 'y'], [1, 'x']], ['c', 'd']), false)).toBeNull();
  });
  it('com ORDER BY a ordem conta', () => {
    expect(compararTabelas(t([[1, 'x'], [2, 'y']]), t([[2, 'y'], [1, 'x']]), true)).toMatch(/ordem/);
  });
  it('explica colunas, linhas a mais e a linha que faltou', () => {
    expect(compararTabelas(t([[1, 'x']]), t([[1]], ['a']), false)).toMatch(/2 colunas/);
    expect(compararTabelas(t([[1, 'x']]), t([[1, 'x'], [2, 'y']]), false)).toMatch(/1 linha, mas vieram 2/);
    expect(compararTabelas(t([[1, 'x'], [2, 'y']]), t([[1, 'x'], [2, 'z']]), false)).toMatch(/\(2, y\)/);
  });
  it('números iguais com arredondamento diferente batem', () => {
    expect(compararTabelas(t([[1 / 3, null]]), t([[0.333333333333, null]]), false)).toBeNull();
  });
});
