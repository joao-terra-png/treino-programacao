Perguntas como "quantos clientes temos?" ou "qual a média de cada disciplina?" não pedem linhas, pedem um
**resumo** delas. Para isso existem as **funções de agregação** e o `GROUP BY`.

## Funções de agregação

Elas recebem a coluna de **várias linhas** e devolvem **um** valor:

| Função       | O que faz                                   |
|--------------|---------------------------------------------|
| `COUNT(*)`   | conta as linhas                             |
| `COUNT(col)` | conta as linhas em que `col` **não** é NULL |
| `SUM(col)`   | soma                                        |
| `AVG(col)`   | média                                       |
| `MIN`, `MAX` | menor e maior                               |

:::executar
```sql
SELECT COUNT(*)     AS clientes,
       COUNT(email) AS com_email,
       MIN(cadastro) AS primeiro,
       MAX(cadastro) AS ultimo
FROM clientes;
```
```entrada
.banco loja
```
:::

`AVG`, `SUM`, `MIN` e `MAX` também **ignoram os NULL**: a média das notas não conta quem ainda está cursando.
Para arredondar, use `ROUND(valor, casas)`.

## `GROUP BY`: um resumo por grupo

`GROUP BY coluna` separa as linhas em grupos com o mesmo valor e calcula a agregação **em cada grupo**. Sai uma
linha por grupo.

:::executar
```sql
SELECT estado, COUNT(*) AS clientes
FROM clientes
GROUP BY estado
ORDER BY clientes DESC;
```
```entrada
.banco loja
```
:::

:::executar
```sql
SELECT disciplina_id,
       COUNT(nota)        AS avaliados,
       ROUND(AVG(nota), 2) AS media
FROM matriculas
GROUP BY disciplina_id;
```
```entrada
.banco escola
```
:::

:::erro-comum Coluna solta no `SELECT`
Com `GROUP BY estado`, cada linha do resultado é um **estado inteiro**. Pedir `nome` junto não faz sentido: qual
dos clientes daquele estado? A regra: no `SELECT` só entram as colunas do `GROUP BY` e agregações. (O SQLite
deixa passar e pega um nome qualquer do grupo; o PostgreSQL dá erro. Não conte com isso.)
:::

## `HAVING`: filtrar os grupos

`WHERE` filtra **linhas antes** de agrupar; `HAVING` filtra **grupos depois**, e por isso pode usar agregações.

:::executar
```sql
SELECT cliente_id, COUNT(*) AS pedidos
FROM pedidos
WHERE status <> 'cancelado'
GROUP BY cliente_id
HAVING COUNT(*) >= 2;
```
```entrada
.banco loja
```
:::

A ordem completa de execução: `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`.

:::quiz
`SELECT COUNT(*) FROM pedidos WHERE status = 'devolvido';` não acha nenhum pedido. O que aparece?
- [ ] nenhuma linha
- [x] uma linha com 0
- [ ] uma linha com NULL
---
Sem `GROUP BY`, uma consulta com agregação sempre devolve **uma** linha, mesmo sem nada para contar. (Já
`SUM` de nada dá NULL.)
:::

:::quiz
Para listar as disciplinas com média **acima de 7**, onde vai a condição `AVG(nota) > 7`?
- [ ] no `WHERE`
- [x] no `HAVING`
- [ ] no `ORDER BY`
---
A média só existe depois de agrupar. O `WHERE` roda antes, linha por linha, e não aceita agregações.
:::
