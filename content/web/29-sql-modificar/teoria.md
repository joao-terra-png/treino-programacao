Até agora só lemos. Os comandos que **mudam** os dados são três: `INSERT` (incluir), `UPDATE` (alterar) e
`DELETE` (apagar). Junto com o `SELECT`, eles formam o **CRUD** que você já viu no back-end: `POST` vira
`INSERT`, `PUT` vira `UPDATE`, `DELETE` vira `DELETE` e `GET` vira `SELECT`.

## `INSERT INTO`

:::executar
```sql
INSERT INTO categorias (id, nome) VALUES (5, 'Esportes');
INSERT INTO produtos (nome, categoria_id, preco, estoque)
VALUES ('Bola de vôlei', 5, 89.90, 10),
       ('Corda de pular', 5, 25.00, 30);

SELECT * FROM produtos WHERE categoria_id = 5;
```
```entrada
.banco loja
```
:::

- Liste as **colunas** antes do `VALUES`: o comando continua certo mesmo se a tabela ganhar colunas novas.
- Uma coluna que você não preencheu recebe o `DEFAULT` dela (ou NULL).
- Numa coluna `INTEGER PRIMARY KEY` deixada de fora, o SQLite escolhe o próximo número (o maior + 1). Por isso os
  produtos novos ganharam os ids 13 e 14.

## `UPDATE … SET … WHERE …`

:::executar
```sql
UPDATE produtos
SET preco = preco * 1.10, estoque = estoque - 1
WHERE categoria_id = 1;

SELECT nome, preco, estoque FROM produtos WHERE categoria_id = 1;
```
```entrada
.banco loja
```
:::

Repare no livro que tinha estoque 0: agora está com `-1`. Nenhuma regra desta tabela impede estoque negativo,
então o banco aceitou. Ele só garante as regras escritas no `CREATE TABLE` (próximo tópico).

## `DELETE FROM … WHERE …`

:::executar
```sql
DELETE FROM itens WHERE pedido_id = 4;
DELETE FROM pedidos WHERE id = 4;

SELECT id, status FROM pedidos;
```
```entrada
.banco loja
```
:::

:::erro-comum Esquecer o `WHERE`
`UPDATE produtos SET preco = 0;` e `DELETE FROM clientes;` valem para **todas** as linhas, e o banco não pede
confirmação. Um hábito que salva: escreva primeiro o `SELECT` com o `WHERE`, confira as linhas e só então troque
o começo por `UPDATE` ou `DELETE`.
:::

## Regras que o banco garante

A tabela recusa dados que quebram as regras dela, e o comando inteiro é desfeito:

:::executar erro
```sql
INSERT INTO produtos (nome, categoria_id, preco) VALUES ('Brinde', 3, 0);
```
```entrada
.banco loja
```
:::

- `CHECK (preco > 0)`, `NOT NULL` e `UNIQUE` (o e-mail do cliente) são conferidos a cada mudança.
- A **chave estrangeira** impede apagar um pedido que ainda tem itens, ou criar um item de um pedido que não
  existe. Por isso, acima, os itens foram apagados **antes** do pedido.

:::nota Nos exercícios
Nestes exercícios a sua resposta muda o banco, e o corretor roda depois uma consulta que mostra a tabela
alterada (o enunciado diz qual). Use o **Executar** para ver como ficou antes de enviar: cada execução começa
com o banco original de novo.
:::

:::quiz
`UPDATE clientes SET estado = 'SP' WHERE cidade = 'Curitiba';` não acha nenhum cliente de Curitiba. O que acontece?
- [ ] dá erro
- [x] nada muda e aparece "0 linhas alteradas"
- [ ] muda todos os clientes
---
Um `WHERE` que não casa com nada não é erro: simplesmente nenhuma linha é alterada.
:::

:::quiz
Em que ordem apagar o pedido 9 e seus itens, se `itens.pedido_id` é chave estrangeira para `pedidos`?
- [x] primeiro os itens, depois o pedido
- [ ] primeiro o pedido, depois os itens
- [ ] tanto faz
---
Se o pedido sumisse primeiro, os itens ficariam apontando para um pedido que não existe, e o banco recusa isso.
:::
