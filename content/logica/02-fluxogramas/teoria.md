Um **fluxograma** desenha o algoritmo: cada passo vira uma forma e as setas mostram a ordem. É útil para
enxergar desvios e repetições antes de escrever o código.

## Os símbolos

| Forma | Significado | Pseudocódigo |
|---|---|---|
| Retângulo arredondado | início ou fim | `inicio`, `fimalgoritmo` |
| Paralelogramo | entrada de dados | `leia(x)` |
| Retângulo | processamento (cálculo, atribuição) | `x <- x + 1` |
| Losango | decisão: a condição é V ou F? | `se`, `enquanto`, `ate` |
| Documento (base ondulada) | saída | `escreva(...)` |

Do losango saem **duas** setas: uma para o caso verdadeiro (V) e outra para o falso (F).

## Um desvio

:::fluxograma
O fluxograma abaixo foi gerado a partir do código. Avance passo a passo e veja o caminho aceso. Depois
marque **"Eu sigo o fluxo"**: antes de cada losango, você diz se a condição é V ou F.

```
algoritmo "aprovacao"
var
   nota: real
inicio
   leia(nota)
   se nota >= 6 entao
      escreval("Aprovado")
   senao
      escreval("Reprovado")
   fimse
   escreval("Fim")
fimalgoritmo
```
```entrada
5.5
```
:::

Troque a entrada para `8` e clique em "Usar esta entrada": o caminho muda.

## Um laço

Quando uma seta **volta** para um losango que já passou, temos uma repetição (um laço). O losango é
testado de novo a cada volta, até a condição dar falso.

:::fluxograma
```
algoritmo "contagem"
var
   i: inteiro
inicio
   i <- 1
   enquanto i <= 3 faca
      escreval(i)
      i <- i + 1
   fimenquanto
   escreval("acabou")
fimalgoritmo
```
:::

:::quiz
Num fluxograma, quantas vezes o losango de um `enquanto` é testado se o corpo do laço roda 3 vezes?
- [ ] 3
- [x] 4
- [ ] 2
---
Três testes dão V (e o corpo roda) e o quarto dá F, que é o que faz o laço terminar.
:::

## Desvio dentro de laço

Os blocos se encaixam: um losango de `se` pode estar dentro do caminho de um laço.

:::fluxograma
```
algoritmo "pares"
var
   i: inteiro
inicio
   para i de 1 ate 4 faca
      se i mod 2 = 0 entao
         escreval(i, " é par")
      fimse
   fimpara
fimalgoritmo
```
:::

O `para` aparece desenhado como três peças: o valor inicial (`i ← 1`), o teste (`i <= 4`) e o incremento
(`i ← i + 1`) no fim de cada volta.

:::nota Fluxograma ou pseudocódigo?
Os dois descrevem a mesma coisa. Fluxogramas são ótimos para algoritmos pequenos e para ver o caminho;
para programas maiores o desenho cresce demais e o pseudocódigo (ou o código) é mais prático.
:::
