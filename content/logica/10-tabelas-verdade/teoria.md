A **tabela-verdade** de uma expressão mostra o valor dela para cada combinação possível de valores das
proposições. Com `n` proposições há `2ⁿ` linhas: 2 variáveis → 4 linhas, 3 → 8, 4 → 16.

## Montando uma tabela, passo a passo

1. **Liste as combinações.** A convenção: a primeira variável fica com metade V e metade F; a segunda alterna
   de dois em dois; a última alterna linha a linha. Assim nenhuma combinação falta nem se repete.
2. **Quebre a expressão** em subexpressões, das mais internas para as externas (respeitando parênteses e
   precedência: `nao`, depois `e`, depois `ou`, depois `->` e `<->`).
3. **Uma coluna por subexpressão**, cada uma calculada a partir das anteriores.

:::tabela-verdade mostrar
Veja como `(p ou q) e nao r` vira quatro colunas: `p ou q`, `nao r` e por fim o `e` das duas.

```expressao
(p ou q) e nao r
```
:::

:::tabela-verdade
Agora você: complete as colunas.

```expressao
nao (p ou q) ou q
```
:::

## Tautologia, contradição e contingência

Olhando a última coluna:

- **tautologia**: V em todas as linhas (`p ou nao p`);
- **contradição**: F em todas as linhas (`p e nao p`);
- **contingência**: depende dos valores (a maioria das expressões).

:::tabela-verdade mostrar
Uma tautologia famosa, o *silogismo hipotético*: se p leva a q e q leva a r, então p leva a r.

```expressao
((p -> q) e (q -> r)) -> (p -> r)
```
:::

:::quiz
Qual destas expressões é uma **contradição**?
- [ ] `p -> p`
- [x] `(p ou q) e (nao p e nao q)`
- [ ] `p xou q`
---
`nao p e nao q` é V só quando `p` e `q` são F; nessa linha, `p ou q` é F. Então as duas partes nunca são V
ao mesmo tempo. `p -> p` é tautologia e `p xou q` é contingência.
:::

## Para que serve no código

Uma condição de `se` é uma expressão lógica. Montar a tabela das partes da condição (com `p` = "a primeira
comparação", `q` = "a segunda"…) mostra **todos** os casos que o programa precisa tratar, e é uma ótima
lista de testes.

:::tabela-verdade livre
Monte a tabela que quiser: `p`, `q`, `r`, `s` e `t` estão disponíveis (até 5 variáveis, 32 linhas).

```expressao
(p -> q) <-> (nao p ou q)
```
:::
