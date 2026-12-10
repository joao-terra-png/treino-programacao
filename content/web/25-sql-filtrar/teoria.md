Até aqui o `SELECT` trazia **todas** as linhas. Quase sempre você quer só algumas, e numa ordem. Para isso
existem `WHERE`, `ORDER BY` e `LIMIT`.

## `WHERE`: escolher as linhas

`WHERE` vem depois do `FROM` e recebe uma **condição**. Só as linhas em que ela é verdadeira entram no resultado.

:::executar
```sql
SELECT nome, preco
FROM produtos
WHERE preco < 50;
```
```entrada
.banco loja
```
:::

Os comparadores são `=`, `<>` (ou `!=`), `<`, `<=`, `>`, `>=`. Atenção: a igualdade no SQL é **um** `=` só.
Condições se juntam com `AND`, `OR` e `NOT` (use parênteses quando misturar `AND` e `OR`).

:::executar
```sql
SELECT nome, cidade
FROM clientes
WHERE estado = 'SP' AND cidade <> 'São Carlos';
```
```entrada
.banco loja
```
:::

## Atalhos: `IN`, `BETWEEN` e `LIKE`

- `status IN ('enviado', 'pendente')` é o mesmo que `status = 'enviado' OR status = 'pendente'`.
- `preco BETWEEN 50 AND 100` inclui as duas pontas (`>= 50 AND <= 100`). Funciona com datas no formato
  `AAAA-MM-DD`, porque nesse formato a ordem do texto é a ordem do tempo.
- `nome LIKE 'Ca%'` compara com um **padrão**: `%` é "qualquer coisa (até nada)" e `_` é "exatamente um
  caractere". No SQLite, o `LIKE` ignora maiúsculas nas letras sem acento.

:::executar
```sql
SELECT id, data, status
FROM pedidos
WHERE data BETWEEN '2025-04-01' AND '2025-06-30'
  AND status IN ('entregue', 'enviado');
```
```entrada
.banco loja
```
:::

## `NULL`: o valor que não existe

`NULL` quer dizer "sem valor" (o cliente não informou o e-mail). Ele não é zero nem texto vazio, e **qualquer
comparação com `NULL` dá `NULL`**, que o `WHERE` trata como falso. Por isso existe `IS NULL` / `IS NOT NULL`.

:::executar
```sql
SELECT nome FROM clientes WHERE email = NULL;      -- nenhuma linha!
SELECT nome FROM clientes WHERE email IS NULL;     -- assim que se pergunta
```
```entrada
.banco loja
```
:::

:::erro-comum `= NULL`
`WHERE email = NULL` nunca acha nada e não dá erro, então passa despercebido. Para perguntar se falta o valor,
é sempre `IS NULL`.
:::

## `ORDER BY` e `LIMIT`

Sem `ORDER BY`, **a ordem das linhas não é garantida** (sai na ordem que o banco achar mais fácil). Para ordenar:

:::executar
```sql
SELECT nome, preco
FROM produtos
ORDER BY preco DESC, nome
LIMIT 3;
```
```entrada
.banco loja
```
:::

- `ASC` (crescente) é o padrão; `DESC` é decrescente. A segunda coluna desempata a primeira.
- `LIMIT n` corta o resultado nas `n` primeiras linhas; `LIMIT n OFFSET k` pula `k` antes (paginação!).
- A ordem em que o banco **executa** é `FROM` → `WHERE` → `SELECT` → `ORDER BY` → `LIMIT`. Por isso dá para
  ordenar por um apelido do `SELECT`, mas não dá para usar o apelido no `WHERE`.

:::nota Como os exercícios conferem a ordem
Quando a resposta tem `ORDER BY`, a ordem das linhas conta. Sem `ORDER BY`, o corretor aceita as linhas em
qualquer ordem (já que o banco também não garante nenhuma).
:::

:::quiz
Quais linhas `WHERE estoque > 0 OR preco < 10 AND estoque = 0` devolve?
- [ ] só as baratas sem estoque
- [x] todas as que têm estoque, mais as baratas sem estoque
- [ ] nenhuma: a condição se contradiz
---
`AND` vem antes de `OR`, como a multiplicação vem antes da soma: a condição é
`estoque > 0 OR (preco < 10 AND estoque = 0)`. Na dúvida, ponha os parênteses.
:::

:::quiz
`SELECT nome FROM clientes WHERE email <> 'ana@exemplo.com';` devolve quantos clientes (de 8, dois sem e-mail)?
- [ ] 7
- [x] 5
- [ ] 8
---
Os dois sem e-mail somem também: `NULL <> 'ana@…'` dá `NULL`, não verdadeiro. Sobram os 7 com e-mail menos a Ana.
:::
