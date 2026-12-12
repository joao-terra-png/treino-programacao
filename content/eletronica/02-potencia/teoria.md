Toda peça que tem tensão e corrente está trocando energia. A **potência** é essa energia por segundo:

**P = V · I** (em watts, W).

Num resistor, juntando com a lei de Ohm, aparecem duas formas úteis:

- **P = R · I²** (quando você sabe a corrente);
- **P = V² / R** (quando você sabe a tensão).

No resistor essa energia vira **calor**. Por isso resistores têm uma potência máxima: os comuns de bancada
aguentam **¼ W** (0,25 W). Passou disso, esquentam demais, escurecem e podem abrir.

:::eletrico pecas=R,V,W,G
12 V em 100 Ω: I = 0,12 A e P = 12 · 0,12 = 1,44 W, quase seis vezes o que um resistor de ¼ W aguenta. Clique
no resistor e veja a potência; troque por 1 kΩ e veja ela cair para 0,144 W.
```circuito
V V1 4,4 4,12 12
G 4,12
W 4,4 12,4
R R1 12,4 12,12 100
W 12,12 4,12
```
:::

## Quem entrega e quem consome

A fonte **entrega** potência; resistores, LEDs e motores **consomem**. A soma do que é consumido é igual ao que a
fonte entrega (a energia não some). Clique na fonte do circuito abaixo e compare com a soma do resistor e do LED.

:::eletrico pecas=R,V,W,G,LED
```circuito
V V1 4,4 4,12 5
G 4,12
R R1 4,4 12,4 220
D LED1 12,4 12,12 vermelho
W 12,12 4,12
```
:::

:::quiz
Um resistor de 1 kΩ com 20 V. Um de ¼ W aguenta?
- [ ] Sim, sobra bastante
- [x] Não: são 0,4 W
- [ ] Depende da cor
---
P = V² / R = 400 / 1000 = 0,4 W, mais que 0,25 W. Use um de ½ W ou um valor maior.
:::

:::nota Bateria e energia
A capacidade de baterias vem em **mAh**: uma de 2000 mAh dá 20 mA por 100 horas (na teoria). Gastar menos
corrente é ganhar autonomia: por isso os resistores de pull-up são de 10 kΩ, e não de 100 Ω (tópico 13).
:::
