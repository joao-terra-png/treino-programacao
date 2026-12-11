Microcontroladores só sabem pôr o pino em 0 V ou 5 V. Para "meia potência" eles **ligam e desligam muito rápido**: é o
**PWM** (modulação por largura de pulso).

- **Período** T: a duração de um ciclo liga-desliga (frequência f = 1/T; no Arduino, ~490 Hz ou ~980 Hz).
- **Ciclo de trabalho** (*duty cycle*): a fração do período em que o pino fica ligado.

O valor **médio** da tensão é **ciclo × amplitude**: 25% de 5 V dá 1,25 V de média. O `analogWrite(pino, 64)` do
Arduino é 64/255 ≈ 25%.

:::eletrico escala=0.01 pecas=F,R,LED,W,G
Uma onda de 100 Hz com 25% num LED: o brilho é proporcional à corrente **média** (o olho faz a média). Selecione a onda
e mexa no ciclo de trabalho; com uma velocidade bem lenta dá para ver o LED piscar de verdade.
```circuito
F F1 4,4 4,12 5 100 25
G 4,12
R R1 4,4 12,4 220
D LED1 12,4 12,12 verde
W 12,12 4,12
```
:::

O PWM controla o brilho de LEDs, a velocidade de motores DC (com um transistor ou ponte H) e a posição de servos
(que leem a largura do pulso).

## Um filtro RC transforma PWM em tensão

Um resistor e um capacitor depois do PWM fazem a média de verdade: se τ = RC for bem maior que o período, o capacitor
não tem tempo de acompanhar cada pulso e fica perto da média, com uma pequena ondulação.

:::eletrico escala=0.01 pecas=F,R,C,W,G,N
1 kHz, 1 kΩ e 10 µF (τ = 10 ms = 10 períodos): Vout sobe e fica perto de 2,5 V. Ponha o Vout no osciloscópio; troque
o C1 por 1 µF e veja a ondulação crescer.
```circuito
F F1 4,4 4,12 5 1k 50
G 4,12
R R1 4,4 12,4 1k
C C1 12,4 12,12 10u
W 12,12 4,12
N Vout 12,4
```
:::

:::quiz
Um PWM de 5 V com `analogWrite(pino, 191)`. A tensão média é cerca de:
- [ ] 1,9 V
- [x] 3,75 V
- [ ] 5 V
---
191 / 255 ≈ 75%; 0,75 · 5 = 3,75 V.
:::

:::erro-comum Medir PWM com o multímetro
Um multímetro comum mostra algo perto da média, mas o pino nunca está nesse valor: ele só vale 0 ou 5 V. Uma carga
que precisa de tensão constante (um sensor, um chip) não pode ser ligada direto num PWM.
:::
