Duas expressões são **equivalentes** quando têm a mesma tabela-verdade: em toda linha, dão o mesmo valor.
Escreve-se `A ≡ B`. Equivalências deixam trocar uma condição complicada por outra mais simples, sem mudar o
comportamento do programa.

Um jeito de testar: `A <-> B` é tautologia exatamente quando `A` e `B` são equivalentes.

## As leis de De Morgan

Negar um `e` vira um `ou` das negações, e vice-versa:

- `nao (p e q)` ≡ `nao p ou nao q`
- `nao (p ou q)` ≡ `nao p e nao q`

"Não é verdade que está calor **e** chovendo" é o mesmo que "não está calor **ou** não está chovendo".

:::tabela-verdade mostrar
A tabela confirma: a última coluna é toda V.

```expressao
nao (p e q) <-> (nao p ou nao q)
```
:::

:::erro-comum Negar só as partes
`nao (p e q)` **não** é `nao p e nao q`. Ao "entrar" com o `nao` nos parênteses, o `e` vira `ou`. Esquecer
isso é um dos erros mais comuns em condições de laços.
:::

## Outras equivalências úteis

| Nome | Equivalência |
|---|---|
| dupla negação | `nao nao p` ≡ `p` |
| comutativa | `p e q` ≡ `q e p`; `p ou q` ≡ `q ou p` |
| distributiva | `p e (q ou r)` ≡ `(p e q) ou (p e r)` |
| condicional | `p -> q` ≡ `nao p ou q` |
| contrapositiva | `p -> q` ≡ `nao q -> nao p` |
| negação da condicional | `nao (p -> q)` ≡ `p e nao q` |

:::tabela-verdade
Complete e confira a distributiva: a última coluna deve sair toda V.

```expressao
p e (q ou r) <-> (p e q) ou (p e r)
```
:::

:::quiz
A recíproca de `p -> q` é `q -> p`. Ela é equivalente a `p -> q`?
- [ ] Sim, sempre.
- [x] Não: com p F e q V, `p -> q` é V e `q -> p` é F.
---
"Se é múltiplo de 4, é par" é verdade; "se é par, é múltiplo de 4" não (o 6). A recíproca não é equivalente;
a contrapositiva é.
:::

## De Morgan no código

Negar condições aparece o tempo todo: o laço "repita **até** a nota ser válida" é o mesmo que "enquanto
a nota **não** for válida".

:::executar
```
algoritmo "de-morgan"
var
   x: inteiro
   a, b: logico
inicio
   x <- 25
   a <- nao (x >= 10 e x <= 20)
   b <- x < 10 ou x > 20
   escreval(a, " ", b)
fimalgoritmo
```
:::

:::lacuna
Reescreva a condição sem o `nao`, aplicando De Morgan. "Continue enquanto não acertou **e** ainda tem
tentativas", negado, é "pare se acertou **ou** acabaram as tentativas".

```
algoritmo "negacao"
var
   acertou, a, b: logico
   t: inteiro
inicio
   acertou <- falso
   para t de 0 ate 4 faca
      a <- nao (nao acertou e t < 3)
      b <- acertou [[ou]] t [[>=]] 3
      escreval(t, ": ", a, " ", b)
   fimpara
fimalgoritmo
```
```saida
0: falso falso
1: falso falso
2: falso falso
3: verdadeiro verdadeiro
4: verdadeiro verdadeiro
```
:::
