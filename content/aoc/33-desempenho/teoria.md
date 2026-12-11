"Este processador é mais rápido" quer dizer: ele executa **o programa que me interessa** em menos tempo. O
número de GHz sozinho não diz isso.

## A equação do desempenho

**Tempo de CPU = instruções × CPI × período do clock = instruções × CPI ÷ frequência**

- **instruções**: dependem do programa, do compilador e do conjunto de instruções;
- **CPI** (ciclos por instrução): depende da organização (monociclo 1, multiciclo 3–5, pipeline perto de 1 mais
  as bolhas) e da mistura de instruções;
- **frequência**: depende da tecnologia e do caminho mais lento entre dois registradores.

:::desempenho cpu
Mude os três números e veja o tempo. Dobrar a frequência só ajuda se o CPI não piorar junto.
:::

## CPI de uma mistura

Cada classe de instrução tem o seu CPI. O CPI médio é a média ponderada pela fração de cada classe:

**CPI = Σ (fração da classe × CPI da classe)**

:::desempenho mix
O multiciclo do lab 10 com uma mistura típica. Mude as porcentagens: um programa cheio de loads fica mais lento.
```mix
alu 50% 4, load 20% 5, store 10% 4, desvio 20% 3
```
:::

## Comparando processadores

Para comparar A e B no mesmo programa, divida os tempos: **aceleração de B sobre A = tempo de A ÷ tempo de B**.
Um valor de 1,25 quer dizer que B é 25% mais rápido.

:::quiz
A roda a 3 GHz com CPI 2; B roda a 2 GHz com CPI 1,2. Com o mesmo programa, qual é mais rápido?
- [ ] A, porque tem o clock mais alto
- [x] B
- [ ] Empatam
---
Por instrução, A gasta 2 ÷ 3 GHz ≈ 0,67 ns e B gasta 1,2 ÷ 2 GHz = 0,6 ns. B é cerca de 11% mais rápido.
:::

## Lei de Amdahl

Acelerar uma parte do programa só ajuda na proporção em que essa parte pesa no tempo total. Se uma fração **f** do
tempo fica **s** vezes mais rápida:

**aceleração = 1 ÷ ((1 − f) + f ÷ s)**

E mesmo com s infinito, a aceleração não passa de **1 ÷ (1 − f)**: a parte que não melhorou vira o gargalo.

:::desempenho amdahl fracao=0.8 fator=4
Com 80% do tempo 4 vezes mais rápido, o programa fica só 2,5 vezes mais rápido. Aumente o fator: a curva achata
perto do limite de 5.
:::

:::erro-comum Usar MIPS ou GHz para comparar
Comparar só a frequência ou só "milhões de instruções por segundo" engana: um conjunto de instruções mais simples
executa mais instruções para o mesmo trabalho, e um clock alto pode vir com CPI alto. Compare o **tempo** do
mesmo programa.
:::
