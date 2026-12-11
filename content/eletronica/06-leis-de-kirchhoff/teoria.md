Quando o circuito não se reduz a série e paralelo (duas fontes, pontes), entram as duas leis de Kirchhoff.

## Lei dos nós (das correntes)

Num **nó** (ponto onde três ou mais fios se encontram), **a corrente que entra é igual à que sai**. As cargas não se
acumulam nem somem no fio.

## Lei das malhas (das tensões)

Percorrendo qualquer caminho **fechado** (malha), a soma das tensões é **zero**: o que as fontes sobem, os resistores
descem. Na prática: em série, as tensões dos resistores somam a da fonte.

:::eletrico pecas=R,V,W,G,N
1 kΩ, 2 kΩ e 3 kΩ em série com 12 V: 2 mA, e as tensões são 2 + 4 + 6 = 12 V. Use a **ponta de prova** entre
pontos diferentes e confira.
```circuito
V V1 4,4 4,12 12
G 4,12
R R1 4,4 10,4 1k
R R2 10,4 16,4 2k
R R3 16,4 16,12 3k
W 16,12 4,12
```
:::

## Análise nodal: o método que o simulador usa

1. Escolha o **terra** (0 V).
2. Dê um nome à tensão de cada nó que falta (V<sub>A</sub>, V<sub>B</sub>…).
3. Em cada nó, escreva a lei dos nós com a lei de Ohm: a corrente de um resistor entre A e B é (V<sub>A</sub> − V<sub>B</sub>) / R.
4. Resolva o sistema.

Com duas fontes, V1 = 10 V e V2 = 9 V, ligadas ao nó A por 1 kΩ e 2 kΩ, e 1 kΩ de A ao terra:

(10 − V<sub>A</sub>)/1k + (9 − V<sub>A</sub>)/2k = V<sub>A</sub>/1k → V<sub>A</sub> = 5,8 V.

:::eletrico pecas=R,V,W,G,N
Confira V(A) e as correntes; depois troque V2 para 3 V e veja a corrente na V2 mudar de sentido.
```circuito
V V1 4,4 4,12 10
G 4,12
R R1 4,4 12,4 1k
N A 12,4
R R3 12,4 12,12 1k
R R2 12,4 20,4 2k
V V2 20,4 20,12 9
W 20,12 12,12
W 12,12 4,12
```
:::

O simulador resolve exatamente esse sistema (a **análise nodal modificada**, que acrescenta a corrente de cada fonte
como incógnita). Em texto, o resultado de todas as peças de uma vez:

:::executar
```circuito
V V1 4,4 4,12 10
G 4,12
R R1 4,4 12,4 1k
N A 12,4
R R3 12,4 12,12 1k
R R2 12,4 20,4 2k
V V2 20,4 20,12 9
W 20,12 12,12
W 12,12 4,12
```
:::

:::quiz
Num nó entram 5 mA e 3 mA, e saem dois fios. Um deles leva 6 mA. E o outro?
- [ ] 8 mA
- [x] 2 mA
- [ ] 14 mA
---
Entram 8 mA, então saem 8 mA: 8 − 6 = 2 mA.
:::
