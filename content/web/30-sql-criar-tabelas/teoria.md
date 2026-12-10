Os bancos de exemplo já vinham prontos. Num projeto seu, é você quem cria as tabelas, e é na criação que se
decidem os **tipos** e as **regras** que o banco vai garantir para sempre. Esse é o lado **DDL** do SQL
(*Data Definition Language*); o que vimos até aqui é o **DML** (manipular dados).

## `CREATE TABLE`

:::executar
```sql
CREATE TABLE tarefas (
  id      INTEGER PRIMARY KEY,
  titulo  TEXT    NOT NULL,
  prazo   TEXT,                      -- data AAAA-MM-DD, opcional
  feita   INTEGER NOT NULL DEFAULT 0  -- 0 = não, 1 = sim
);

INSERT INTO tarefas (titulo, prazo) VALUES ('Estudar SQL', '2025-11-10');
INSERT INTO tarefas (titulo) VALUES ('Lavar a louça');
SELECT * FROM tarefas;
```
:::

Sem `.banco`, a preparação começa com um banco **vazio**. Cada coluna tem:

- um **tipo**: no SQLite, `INTEGER`, `REAL`, `TEXT` e `BLOB` (outros bancos têm muito mais: `VARCHAR(100)`,
  `DATE`, `BOOLEAN`…). O SQLite não tem tipo de data nem booleano: datas viram texto `AAAA-MM-DD` e booleanos
  viram 0 e 1;
- **restrições** (opcionais), as regras que o banco confere a cada `INSERT` e `UPDATE`.

## As restrições

| Restrição                      | Garante que…                                             |
|--------------------------------|----------------------------------------------------------|
| `PRIMARY KEY`                  | o valor identifica a linha (único e não nulo)            |
| `NOT NULL`                     | a coluna sempre tem valor                                |
| `UNIQUE`                       | dois registros não repetem o valor (o e-mail, por exemplo) |
| `DEFAULT valor`                | quem não informar a coluna recebe esse valor             |
| `CHECK (condição)`             | a condição vale em toda linha (`preco > 0`)              |
| `REFERENCES tabela(coluna)`    | o valor existe na outra tabela (chave estrangeira)       |

Uma chave primária de **duas colunas** (um aluno pode se matricular numa disciplina uma vez por semestre) vai
numa linha própria: `PRIMARY KEY (pedido_id, produto_id)`. Veja como a tabela `itens` da loja foi criada:

:::executar
```sql
.esquema itens
```
```entrada
.banco loja
```
:::

## Regras que o banco recusa

:::executar erro
```sql
CREATE TABLE contas (
  id    INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  saldo REAL NOT NULL DEFAULT 0 CHECK (saldo >= 0)
);
INSERT INTO contas (email) VALUES ('a@exemplo.com');
INSERT INTO contas (email, saldo) VALUES ('b@exemplo.com', 50);
INSERT INTO contas (email) VALUES ('a@exemplo.com');
```
:::

Melhor o banco recusar do que guardar lixo: um bug no servidor não consegue criar duas contas com o mesmo
e-mail nem saldo negativo.

:::nota Chaves estrangeiras no SQLite
Por compatibilidade, o SQLite só confere `REFERENCES` com `PRAGMA foreign_keys = ON;`. Aqui no site isso já vem
ligado; num projeto seu, rode esse comando ao abrir a conexão.
:::

## Mudar e apagar tabelas

- `ALTER TABLE produtos ADD COLUMN ativo INTEGER NOT NULL DEFAULT 1;` acrescenta uma coluna (as linhas que já
  existem recebem o `DEFAULT`).
- `ALTER TABLE tarefas RENAME TO afazeres;` renomeia.
- `DROP TABLE tarefas;` apaga a tabela **e os dados**, sem volta.
- `CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);` cria um **índice**: o banco passa a achar os pedidos
  de um cliente sem ler a tabela toda (como o índice remissivo de um livro). As chaves primárias já têm índice.

## Ver a estrutura com SQL

Além do `.esquema`, o SQLite descreve as tabelas como se fossem tabelas, e dá para consultar com `SELECT`:

:::executar
```sql
SELECT name, type, "notnull", dflt_value, pk
FROM pragma_table_info('produtos');

SELECT "from", "table", "to"
FROM pragma_foreign_key_list('itens');
```
```entrada
.banco loja
```
:::

Os exercícios deste tópico usam essas consultas para conferir a tabela que você criou.

:::quiz
Qual restrição impede cadastrar dois clientes com o mesmo e-mail, mas deixa vários clientes **sem** e-mail?
- [x] `UNIQUE`
- [ ] `NOT NULL UNIQUE`
- [ ] `PRIMARY KEY`
---
`UNIQUE` aceita vários NULL (NULL não é igual a nada, nem a outro NULL). `NOT NULL` obrigaria todo mundo a
informar o e-mail, e a chave primária também não aceita NULL.
:::

:::quiz
`ALTER TABLE clientes ADD COLUMN vip INTEGER NOT NULL;` (sem `DEFAULT`) numa tabela com 8 clientes. O que acontece?
- [ ] a coluna é criada com NULL nos 8
- [x] dá erro: as linhas existentes ficariam sem valor numa coluna `NOT NULL`
- [ ] a coluna é criada com 0 nos 8
---
Para acrescentar uma coluna `NOT NULL` numa tabela que já tem linhas, é preciso dizer o `DEFAULT` delas.
:::
