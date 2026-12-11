Dois resistores em série dividem a tensão na proporção das resistências. O ponto do meio é a saída do **divisor de
tensão**:

**Vout = Vin · R2 / (R1 + R2)**

(R2 é o de baixo, entre a saída e o terra.)

:::eletrico pecas=R,V,W,G,N
12 V com 1 kΩ em cima e 2 kΩ embaixo: Vout = 12 · 2/3 = 8 V. Troque R2 e veja Vout mudar.
```circuito
V V1 4,4 4,12 12
G 4,12
W 4,4 10,4
R R1 10,4 10,8 1k
R R2 10,8 10,12 2k
W 10,12 4,12
N Vout 10,8
```
:::

Usos: baixar 5 V para os 3,3 V de um sensor, ler um sensor resistivo (LDR, termistor) com o conversor analógico do
Arduino, gerar uma referência.

## O potenciômetro

Um **potenciômetro** é um resistor com um terceiro terminal, o **cursor**, que desliza sobre ele: é um divisor que
você ajusta girando o eixo.

:::eletrico pecas=P,V,W,G,N
Clique no potenciômetro e arraste o cursor: Cursor vai de 0 a 5 V. É assim que um botão de volume (ou o joystick)
vira uma tensão que o Arduino lê.
```circuito
V V1 4,4 4,12 5
G 4,12
W 4,4 10,4
P P1 10,4 10,10 10k 0.5
W 10,10 10,12
W 10,12 4,12
N Cursor 8,7
```
:::

## O efeito da carga

A fórmula só vale com a saída **sem carga**. Ligar uma carga RL na saída põe RL em paralelo com R2, e Vout cai.

:::eletrico pecas=R,V,W,G,N
10 kΩ e 10 kΩ dariam 6 V, mas a carga de 10 kΩ derruba Vout para 4 V. Troque RL por 1 MΩ: volta quase a 6 V.
```circuito
V V1 4,4 4,12 12
G 4,12
W 4,4 10,4
R R1 10,4 10,8 10k
R R2 10,8 10,12 10k
W 10,12 4,12
N Vout 10,8
R RL 10,8 16,8 10k
W 16,8 16,12
W 16,12 10,12
```
:::

:::erro-comum Alimentar um motor com um divisor
Divisores servem para **sinais** (cargas que puxam pouca corrente). Para alimentar alguma coisa use um regulador de
tensão: com a carga ligada, o divisor "afunda".
:::

:::quiz
Com Vin = 9 V, R1 = 2 kΩ e R2 = 1 kΩ, Vout vale:
- [x] 3 V
- [ ] 6 V
- [ ] 4,5 V
---
9 · 1 / (2 + 1) = 3 V. O resistor de baixo é o menor, então a saída fica com a menor parte.
:::
