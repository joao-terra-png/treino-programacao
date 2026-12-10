Num banco relacional, cada informação mora num lugar só: o pedido guarda o **id** do cliente, não o nome dele.
Se a Ana mudar de nome, muda uma linha só. O preço disso: para mostrar "pedido 3, da Ana", é preciso **juntar**
as duas tabelas. Isso é o `JOIN`.

## Chave primária e chave estrangeira

- `clientes.id` é a **chave primária**: identifica cada cliente.
- `pedidos.cliente_id` é uma **chave estrangeira**: guarda o id de um cliente que existe
  (`REFERENCES clientes(id)` no `CREATE TABLE`; o banco recusa um id que não existe).

## `JOIN … ON …`

`JOIN` combina cada linha de uma tabela com as linhas da outra que satisfazem a condição do `ON`:

:::executar
```sql
SELECT pedidos.id, pedidos.data, clientes.nome
FROM pedidos
JOIN clientes ON clientes.id = pedidos.cliente_id;
```
```entrada
.banco loja
```
:::

Quando as duas tabelas têm colunas com o mesmo nome (as duas têm `id`), diga de qual é: `pedidos.id`. Para
escrever menos, dê **apelidos** às tabelas:

:::executar
```sql
SELECT p.nome AS produto, c.nome AS categoria, p.preco
FROM produtos AS p
JOIN categorias AS c ON c.id = p.categoria_id
ORDER BY c.nome, p.nome;
```
```entrada
.banco loja
```
:::

Dá para encadear: `itens` liga `pedidos` a `produtos`.

:::executar
```sql
SELECT i.pedido_id, pr.nome, i.quantidade, i.quantidade * i.preco_unitario AS subtotal
FROM itens AS i
JOIN produtos AS pr ON pr.id = i.produto_id
WHERE i.pedido_id IN (1, 2);
```
```entrada
.banco loja
```
:::

:::erro-comum Esquecer o `ON`
No SQLite, `FROM pedidos JOIN clientes` sem `ON` não dá erro: combina **cada** pedido com **cada** cliente
(10 × 8 = 80 linhas, quase todas sem sentido). Se o resultado tiver linhas demais, confira o `ON`.
:::

## `LEFT JOIN`: manter quem não tem par

O `JOIN` comum (o `INNER JOIN`) só mostra as linhas que **acharam par**. Clientes sem nenhum pedido somem. O
`LEFT JOIN` mantém **todas** as linhas da tabela da esquerda e preenche as colunas da direita com `NULL` quando
não há par:

:::executar
```sql
SELECT c.nome, p.id AS pedido
FROM clientes AS c
LEFT JOIN pedidos AS p ON p.cliente_id = c.id
ORDER BY c.nome;
```
```entrada
.banco loja
```
:::

O Fábio e o Heitor aparecem com `pedido` vazio. Juntando com `WHERE p.id IS NULL`, sobram exatamente **os
clientes que nunca compraram**, um padrão muito usado.

## Junção com agregação

`JOIN` e `GROUP BY` combinam bem: primeiro junta, depois agrupa.

:::executar
```sql
SELECT c.nome, COUNT(*) AS pedidos
FROM clientes AS c
JOIN pedidos AS p ON p.cliente_id = c.id
GROUP BY c.id, c.nome
ORDER BY pedidos DESC, c.nome;
```
```entrada
.banco loja
```
:::

:::quiz
`clientes` tem 8 linhas e 2 clientes nunca fizeram pedido. Quantas linhas tem
`SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id;` (10 pedidos)?
- [ ] 8
- [x] 12
- [ ] 10
---
Cada um dos 10 pedidos aparece com seu cliente, e os 2 clientes sem pedido aparecem uma vez cada, com `NULL`
nas colunas do pedido: 10 + 2.
:::

:::quiz
Para contar os pedidos de **cada** cliente, inclusive os que têm zero, qual `COUNT` usar depois do `LEFT JOIN`?
- [ ] `COUNT(*)`
- [x] `COUNT(p.id)`
- [ ] `COUNT(c.id)`
---
Um cliente sem pedido ainda ocupa **uma** linha (com `p.id` NULL). `COUNT(*)` contaria essa linha como 1;
`COUNT(p.id)` ignora o NULL e dá 0.
:::
