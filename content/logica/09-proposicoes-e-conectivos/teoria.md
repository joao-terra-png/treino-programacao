Uma **proposição** é uma afirmação que é **verdadeira (V)** ou **falsa (F)**, nunca as duas.

- "2 é par" é uma proposição (V).
- "Brasília é a capital da Argentina" é uma proposição (F).
- "Que horas são?" não é: perguntas, ordens e exclamações não têm valor de verdade.
- "x > 3" também não é, enquanto não soubermos o valor de `x`.

Usamos letras (`p`, `q`, `r`…) para as proposições e **conectivos** para combinar proposições em outras
maiores. No pseudocódigo, as mesmas palavras são os operadores lógicos.

## Os conectivos

| Nome | Símbolo | Aqui | Lê-se | V quando |
|---|---|---|---|---|
| negação | ¬p | `nao p` | não p | p é F |
| conjunção | p ∧ q | `p e q` | p e q | as duas são V |
| disjunção | p ∨ q | `p ou q` | p ou q | pelo menos uma é V |
| ou exclusivo | p ⊕ q | `p xou q` | ou p ou q | exatamente uma é V |
| condicional | p → q | `p -> q` | se p, então q | não é o caso de p V e q F |
| bicondicional | p ↔ q | `p <-> q` | p se e somente se q | p e q têm o mesmo valor |

:::tabela-verdade mostrar
A tabela-verdade lista **todas** as combinações de valores das proposições. Com duas, são 4 linhas.

```expressao
p e q
```
:::

## O "ou" da lógica é inclusivo

No português, "café ou chá?" costuma querer dizer **um dos dois**. Na lógica, `p ou q` também é V quando
as duas são V. Para "um ou outro, mas não os dois", existe o `xou`.

## A condicional

`p -> q` é a mais estranha à primeira vista. Pense nela como uma **promessa**: "se fizer sol (p), vou à praia (q)".

- Fez sol e fui à praia: promessa cumprida (V).
- Fez sol e não fui: promessa quebrada (F).
- Não fez sol: não dá para acusar de quebrar a promessa, fosse eu à praia ou não (V).

:::tabela-verdade
Complete a tabela da condicional (toque numa célula para alternar entre V e F).

```expressao
p -> q
```
:::

:::quiz
"Se o número é múltiplo de 4, então é par." Para qual número esta condicional é **falsa**?
- [ ] 6
- [ ] 8
- [x] Nenhum
---
A condicional só é falsa se a primeira parte for V e a segunda F: um múltiplo de 4 que não é par. Isso não
existe. O 6 é par sem ser múltiplo de 4, mas isso não quebra a "promessa".
:::

## Na prática

:::executar
```
algoritmo "conectivos"
var
   p, q: logico
inicio
   p <- 7 > 3
   q <- 2 = 5
   escreval("p = ", p, ", q = ", q)
   escreval("p e q: ", p e q)
   escreval("p ou q: ", p ou q)
   escreval("p xou q: ", p xou q)
   escreval("p -> q: ", p -> q)
   escreval("nao q: ", nao q)
fimalgoritmo
```
:::

:::tabela-verdade livre
Experimente: digite qualquer expressão com `p`, `q` e `r` e veja a tabela montada na hora.
:::
