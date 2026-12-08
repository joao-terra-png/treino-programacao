Uma **condicional** faz o algoritmo escolher um caminho. A condição é uma expressão lógica: se for
verdadeira, um bloco roda; se for falsa, outro (ou nenhum).

## `se ... entao ... senao ... fimse`

:::passo-a-passo
```
algoritmo "faixa"
var
   t: real
inicio
   leia(t)
   se t >= 37.5 entao
      escreval("Febre")
   senao
      escreval("Normal")
   fimse
   escreval("Medição registrada")
fimalgoritmo
```
```entrada
38.2
```
:::

O `senao` é opcional. Sem ele, se a condição for falsa o programa simplesmente pula o bloco.

:::erro-comum Esquecer o `fimse`
Cada `se` precisa do seu `fimse`. Indentar (deslocar para a direita) o que está dentro não é obrigatório no
pseudocódigo, mas deixa claro onde cada bloco começa e termina.
:::

## Condições aninhadas

Um `se` dentro do `senao` de outro permite mais de dois caminhos. Só **um** deles é executado.

:::fluxograma
```
algoritmo "conceito"
var
   nota: real
inicio
   leia(nota)
   se nota >= 9 entao
      escreval("A")
   senao
      se nota >= 7 entao
         escreval("B")
      senao
         se nota >= 5 entao
            escreval("C")
         senao
            escreval("D")
         fimse
      fimse
   fimse
fimalgoritmo
```
```entrada
7.5
```
:::

Repare na ordem dos testes: quando chegamos no `nota >= 7`, já sabemos que a nota é menor que 9. Por isso
não precisamos escrever `nota >= 7 e nota < 9`.

:::preveja
```
algoritmo "aninhado"
var
   x: inteiro
inicio
   x <- 15
   se x > 10 entao
      escreval("grande")
   fimse
   se x > 5 entao
      escreval("médio")
   senao
      escreval("pequeno")
   fimse
fimalgoritmo
```
```saida
grande
médio
```
:::

Aqui os dois `se` são **independentes** (um depois do outro, não um dentro do outro): os dois são testados.

## `escolha ... caso`

Quando a decisão depende do **valor** de uma variável, `escolha` é mais limpo que uma escada de `se`:

:::executar
```
algoritmo "menu"
var
   op: inteiro
inicio
   leia(op)
   escolha op
   caso 1
      escreval("Novo jogo")
   caso 2, 3
      escreval("Carregar")
   outrocaso
      escreval("Opção inválida")
   fimescolha
fimalgoritmo
```
```entrada
3
```
:::

Um `caso` pode ter vários valores separados por vírgula. `outrocaso` pega todo o resto.

:::quiz
Com `x = 4`, o que o trecho escreve?

```
se x > 2 entao
   escreval("a")
senao
   se x > 3 entao
      escreval("b")
   fimse
fimse
```
- [x] `a`
- [ ] `a` e `b`
- [ ] `b`
---
A primeira condição já é verdadeira, então o `senao` (onde está o segundo teste) nem é olhado.
:::

:::comparacao Python
Em Python a escada de `se` aninhados vira `if ... elif ... else`, e o `escolha` vira `match`
(ou um dicionário). Em C e C#, `if/else if/else` e `switch`.
:::
