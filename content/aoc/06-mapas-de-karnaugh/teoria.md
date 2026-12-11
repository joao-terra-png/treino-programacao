Simplificar com a álgebra exige "enxergar" as leis certas. O **mapa de Karnaugh** transforma isso num jogo
visual: a tabela-verdade é redesenhada como uma grade em que **vizinhos diferem em um bit só**, e simplificar é
agrupar os uns.

## A grade

Com 3 variáveis, A escolhe a linha e BC a coluna. As colunas seguem o **código Gray** (`00, 01, 11, 10`), em
que de uma para a próxima muda um bit só. Cada célula é um mintermo (o número pequeno no canto).

:::karnaugh A B C
Clique nas células para trocar 0 → 1 → X. O mapa já começa com a função maioria (`Σm(3, 5, 6, 7)`): veja os
três grupos de dois e a expressão `AB + AC + BC`.
```funcao
m(3,5,6,7)
```
:::

## As regras dos grupos

1. Agrupe só **uns** (e, se ajudar, os X).
2. Os grupos são retângulos com **1, 2, 4, 8 ou 16** células (potências de 2).
3. O mapa **dá a volta**: a última coluna é vizinha da primeira, e a última linha da primeira (os quatro
   cantos de um mapa de 4 variáveis formam um grupo).
4. Grupos **maiores** são melhores (menos literais); **menos** grupos são melhores (menos termos). Eles podem se
   sobrepor.
5. Cada grupo vira um produto com as variáveis que **não mudam** dentro dele.

Um grupo de 2 elimina uma variável, um de 4 elimina duas, um de 8 elimina três. Num grupo que cobre `A = 1` e
B variando, B some: é a lei `AB + AB' = A` acontecendo no desenho.

:::quiz
Num mapa de 4 variáveis, um grupo de 4 células sobra com quantos literais?
- [ ] 4
- [ ] 3
- [x] 2
- [ ] 1
---
Cada vez que o grupo dobra, uma variável deixa de ser constante e some. 16 células = 4 variáveis; 4 células = 2
variáveis variando, sobram 4 − 2 = 2.
:::

## Quatro variáveis e o "dá a volta"

:::karnaugh A B C D
Os quatro cantos (mintermos 0, 2, 8 e 10) formam um grupo: `B'D'`. Experimente marcar outras células.
```funcao
m(0,2,8,10,5,7,13,15)
```
:::

## Don't cares (X)

Às vezes uma combinação de entradas **nunca acontece**. Num display de 7 segmentos que mostra um dígito BCD
(0 a 9), as entradas 10 a 15 não existem. Na saída delas tanto faz 0 ou 1: marcamos **X** e usamos como 1
quando isso deixa um grupo maior.

:::karnaugh A B C D
O segmento **a** do display (o de cima) acende nos dígitos 0, 2, 3, 5, 6, 7, 8 e 9. Com os X de 10 a 15, o
mínimo é `A + C + BD + B'D'`. Troque os X por 0 e veja quanto a expressão cresce.
```funcao
m(0,2,3,5,6,7,8,9) d(10,11,12,13,14,15)
```
:::

:::erro-comum Grupos que não são retângulos (ou de 3)
Três uns em L ou em linha **não** formam um grupo: use dois grupos de 2 sobrepostos. E não esqueça os vizinhos
das bordas (a volta), que parecem longe no desenho.
:::

O método também funciona ao contrário (agrupando **zeros**, para um produto de somas), e acima de 4 variáveis
usa-se um algoritmo (Quine-McCluskey, o mesmo que o site usa para conferir suas respostas).
