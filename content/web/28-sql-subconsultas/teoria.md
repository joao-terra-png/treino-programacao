Uma consulta pode usar o resultado de **outra consulta** dentro dela: é a **subconsulta**, sempre entre
parênteses. Junto com o `CASE` (um "se" dentro do SQL), ela responde perguntas que um `SELECT` simples não alcança.

## Subconsulta que dá um valor

"Quais produtos custam mais que a média?" Primeiro é preciso **saber** a média; a subconsulta calcula e o `WHERE`
usa:

:::executar
```sql
SELECT nome, preco
FROM produtos
WHERE preco > (SELECT AVG(preco) FROM produtos)
ORDER BY preco DESC;
```
```entrada
.banco loja
```
:::

Não dá para escrever `WHERE preco > AVG(preco)`: agregação não entra no `WHERE` (tópico anterior). A subconsulta
resolve, porque é uma consulta separada, que roda inteira e devolve **um número**.

## Subconsulta que dá uma lista: `IN`

Se a subconsulta devolve uma coluna com várias linhas, ela vira uma lista para o `IN`:

:::executar
```sql
-- clientes que já compraram algo da categoria 1 (Livros)
SELECT nome
FROM clientes
WHERE id IN (
  SELECT p.cliente_id
  FROM pedidos AS p
  JOIN itens AS i ON i.pedido_id = p.id
  JOIN produtos AS pr ON pr.id = i.produto_id
  WHERE pr.categoria_id = 1
);
```
```entrada
.banco loja
```
:::

O mesmo daria para fazer com `JOIN` (e `DISTINCT`, porque a Ana comprou dois livros). Muitas vezes a subconsulta
lê mais parecido com a pergunta.

## `EXISTS` e `NOT EXISTS`

`EXISTS (subconsulta)` é verdadeiro se a subconsulta devolve **alguma** linha. A subconsulta pode citar a linha
de fora (`pr.id` abaixo): ela roda de novo para cada produto. É a **subconsulta correlacionada**.

:::executar
```sql
-- produtos que nunca foram vendidos
SELECT pr.nome
FROM produtos AS pr
WHERE NOT EXISTS (
  SELECT 1 FROM itens AS i WHERE i.produto_id = pr.id
);
```
```entrada
.banco loja
```
:::

:::erro-comum `NOT IN` com NULL
Se a lista do `NOT IN` tiver um `NULL`, o resultado fica **vazio**: `x NOT IN (1, NULL)` nunca é verdadeiro
(o banco não sabe se `x` é igual ao valor desconhecido). Com `NOT EXISTS` isso não acontece.
:::

## `CASE`: um "se" dentro do SQL

`CASE WHEN condição THEN valor … ELSE valor END` escolhe um valor por linha, como um `if`/`else if`:

:::executar
```sql
SELECT nome,
       preco,
       CASE
         WHEN preco < 50  THEN 'barato'
         WHEN preco < 200 THEN 'médio'
         ELSE 'caro'
       END AS faixa
FROM produtos;
```
```entrada
.banco loja
```
:::

As condições são testadas em ordem e vale a **primeira** verdadeira. Sem `ELSE`, o que não casar vira `NULL`.

:::quiz
`SELECT nome FROM produtos WHERE preco = (SELECT MAX(preco) FROM produtos);` devolve o quê?
- [x] o nome do produto mais caro (ou de todos empatados no maior preço)
- [ ] um erro, porque `MAX` não pode ficar no `WHERE`
- [ ] todos os produtos
---
A agregação está dentro da subconsulta, que roda separada e devolve um número. O `WHERE` de fora só compara com ele.
:::

:::quiz
Uma nota 7.0 cai em qual faixa?
`CASE WHEN nota >= 6 THEN 'aprovado' WHEN nota >= 7 THEN 'bom' ELSE 'reprovado' END`
- [x] aprovado
- [ ] bom
- [ ] as duas
---
Vale a **primeira** condição verdadeira. Como `>= 6` vem antes, o `'bom'` nunca aparece: ponha as condições mais
restritas primeiro.
:::
