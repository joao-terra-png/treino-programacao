O **LED** é um diodo que emite luz. Duas coisas importam para ligá-lo:

- quando conduz, ele fica com uma tensão quase fixa, a **queda direta** V<sub>LED</sub>, que depende da cor:
  vermelho ≈ 1,8 V, amarelo ≈ 2,0 V, verde ≈ 2,2 V, azul e branco ≈ 3,2 V;
- a corrente precisa ser limitada: LEDs comuns trabalham com **10 a 20 mA**.

Ligado direto numa fonte, nada limita a corrente e o LED queima. O **resistor em série** fica com a tensão que sobra:

**R = (V<sub>fonte</sub> − V<sub>LED</sub>) / I**

:::led
:::

:::eletrico pecas=R,V,W,G,LED
LED vermelho com 220 Ω em 5 V: (5 − 1,8) / 220 ≈ 14,5 mA. Troque o resistor por 47 Ω e veja o aviso; troque o LED
por um azul (clique nele) e veja a corrente cair.
```circuito
V V1 4,4 4,12 5
G 4,12
R R1 4,4 12,4 220
D LED1 12,4 12,12 vermelho
W 12,12 4,12
```
:::

## Polaridade

O LED só acende num sentido: o **anodo** (perna maior, +) para o lado positivo e o **catodo** (perna menor, lado
chanfrado do encapsulamento) para o negativo. Ao contrário, ele simplesmente não conduz (e aguenta poucos volts
invertidos).

## Vários LEDs

- **Em série**: as quedas somam (dois vermelhos = 3,6 V) e um resistor só serve para os dois.
- **Em paralelo**: cada LED com o **seu** resistor. Com um resistor só para vários LEDs em paralelo, o de menor queda
  pega quase toda a corrente.

:::erro-comum Resistor no "lado errado"
Tanto faz o resistor antes ou depois do LED: em série a corrente é a mesma. O que não pode é faltar o resistor.
:::

:::quiz
LED verde (2,2 V) em 5 V com 15 mA. O resistor ideal é:
- [ ] 333 Ω
- [x] 187 Ω (use 220 Ω)
- [ ] 147 Ω
---
(5 − 2,2) / 0,015 ≈ 187 Ω. O comercial acima mais próximo é 220 Ω, que dá uns 12,7 mA: um pouco menos de corrente é
mais seguro do que um pouco mais.
:::
