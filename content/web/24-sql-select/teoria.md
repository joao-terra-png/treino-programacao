Nos tópicos de back-end, os dados ficavam numa lista na memória do servidor e sumiam a cada reinício. Para
guardar de verdade (e consultar milhões de linhas rapidinho), os servidores usam um **banco de dados**. O tipo
mais comum é o **relacional**, e a linguagem para conversar com ele é o **SQL** (*Structured Query Language*,
fala-se "és-quê-éle" ou "síquel").

## Tabelas, linhas e colunas

Um banco relacional guarda **tabelas**. Cada tabela tem **colunas** fixas (com um tipo) e quantas **linhas**
precisar. A tabela `produtos` do banco de exemplo **loja**:

| id | nome                  | categoria_id | preco  | estoque |
|----|-----------------------|--------------|--------|---------|
| 1  | Algoritmos: Teoria…   | 1            | 289.9  | 12      |
| 3  | Mouse sem fio         | 2            | 79.9   | 35      |
| 6  | Caderno universitário | 3            | 24.9   | 150     |
| …  | …                     | …            | …      | …       |

- Cada linha é **um** produto; cada coluna, uma informação sobre ele.
- A coluna `id` é a **chave primária**: identifica a linha (não se repete).
- `categoria_id` aponta para uma linha da tabela `categorias`: é uma **chave estrangeira** (tópico de junções).

:::nota Onde o SQL roda aqui
No site, o SQL roda num **SQLite** dentro do navegador (o mesmo banco que está no seu celular, em quase todo app).
A caixa "Preparação do banco" carrega um banco de exemplo: `.banco loja` ou `.banco escola`. Comandos que começam
com ponto são do terminal, não do SQL: `.tabelas` lista as tabelas e `.esquema produtos` mostra como a tabela foi
criada. Nos exercícios, as tabelas aparecem no enunciado.
:::

:::executar
```sql
.tabelas
.esquema produtos
```
```entrada
.banco loja
```
:::

## `SELECT … FROM …`

`SELECT` escolhe **colunas**; `FROM` diz de que **tabela**. O resultado de uma consulta é sempre uma tabela.

:::executar
```sql
SELECT nome, preco
FROM produtos;
```
```entrada
.banco loja
```
:::

- `SELECT *` traz todas as colunas (bom para explorar; num programa, prefira listar as que precisa).
- O SQL não liga para maiúsculas nas palavras-chave (`select` funciona), mas o costume é escrevê-las em
  MAIÚSCULAS e os nomes em minúsculas.
- Quebras de linha e espaços não importam. O `;` termina o comando (obrigatório entre um comando e outro).
- Texto vai entre **aspas simples**: `'Ana'`. Aspas duplas são para nomes de coluna esquisitos.

## Contas e apelidos (`AS`)

Dá para calcular no `SELECT`, como numa planilha, e dar um **apelido** à coluna com `AS`:

:::executar
```sql
SELECT nome,
       preco,
       preco * 0.9          AS com_desconto,
       estoque * preco      AS valor_em_estoque,
       nome || ' (' || id || ')' AS etiqueta
FROM produtos;
```
```entrada
.banco loja
```
:::

`||` **junta textos** no SQL (no SQLite e no PostgreSQL; no MySQL é `CONCAT(a, b)`).

:::erro-comum Esquecer a vírgula
`SELECT nome preco FROM produtos` não dá erro: o SQL entende `preco` como **apelido** de `nome` (o `AS` é
opcional). O resultado sai com uma coluna só, chamada `preco`, cheia de nomes. Confira as vírgulas.
:::

## `DISTINCT`: sem repetidos

:::executar
```sql
SELECT DISTINCT cidade, estado
FROM clientes;
```
```entrada
.banco loja
```
:::

Sem o `DISTINCT`, São Carlos apareceria três vezes (três clientes moram lá). Com ele, cada combinação de
`cidade` e `estado` aparece uma vez.

:::quiz
A tabela `clientes` tem 8 linhas. Quantas linhas tem o resultado de `SELECT nome, cidade FROM clientes;`?
- [ ] 2
- [x] 8
- [ ] depende de quantas cidades diferentes existem
---
Sem `WHERE` (filtro) nem `DISTINCT`, o `SELECT` devolve uma linha para cada linha da tabela, só com as colunas
pedidas.
:::

:::quiz
O que `SELECT nome, preco * 2 AS dobro FROM produtos;` faz com a tabela `produtos`?
- [ ] dobra os preços guardados
- [x] nada: só mostra uma coluna calculada no resultado
- [ ] cria a coluna `dobro` na tabela
---
`SELECT` só **lê**. Mudar dados é com `UPDATE`, e criar colunas com `ALTER TABLE` (tópicos mais à frente).
:::

:::comparacao Planilha
Uma tabela é como uma aba de planilha com cabeçalhos fixos, e o `SELECT` é como escolher colunas e criar uma
coluna de fórmula. A diferença: o banco garante os tipos e as regras (sem texto na coluna de preço), aguenta
milhões de linhas e vários programas usando ao mesmo tempo.
:::
