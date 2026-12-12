Um pino de Arduino dá uns 20 mA. Para ligar um motor, um relé ou uma fita de LEDs, um **transistor** faz o papel de
chave: uma corrente pequena na **base** controla uma corrente grande entre **coletor** e **emissor**.

No transistor **NPN** (BC548, 2N2222), com o emissor no terra:

- a junção **base-emissor** é um diodo: conduz com V<sub>BE</sub> ≈ 0,7 V;
- a corrente do coletor é o **ganho β** (h<sub>FE</sub>, uns 100) vezes a da base: **I<sub>C</sub> = β · I<sub>B</sub>**…
- … até o limite do que o circuito do coletor deixa passar.

## Três regiões

| Região | Quando | O que acontece |
|---|---|---|
| **Corte** | base sem corrente (V<sub>BE</sub> < 0,7 V) | chave aberta: I<sub>C</sub> = 0 |
| **Ativa** | β · I<sub>B</sub> menor que o limite do coletor | amplificador: I<sub>C</sub> = β · I<sub>B</sub> |
| **Saturação** | β · I<sub>B</sub> maior que o limite | chave fechada: V<sub>CE</sub> ≈ 0,2 V |

Como chave, queremos só **corte** e **saturação**.

:::eletrico pecas=Q,R,V,S,W,G,LED
Feche **S1**: I<sub>B</sub> = (5 − 0,7) / 10 kΩ = 0,43 mA, que daria 43 mA no coletor, mas o LED com 330 Ω só deixa
passar uns 9 mA: o transistor satura e o LED acende. Clique no transistor para ver V<sub>CE</sub>, I<sub>B</sub> e
o estado; troque RB por 1 MΩ e veja ele sair da saturação.
```circuito
V V1 4,2 4,12 5
G 4,12
W 4,2 8,2
W 8,2 14,2
R R1 14,2 14,4 330
D LED1 14,4 14,6 vermelho
S S1 8,2 8,4 aberta
R RB 8,4 8,8 10k
W 8,8 12,8
Q Q1 12,8
W 14,10 14,12
W 14,12 4,12
```
:::

## Dimensionando o resistor de base

1. Corrente que a carga precisa com o transistor saturado: I<sub>C</sub>.
2. Base mínima: I<sub>B</sub> = I<sub>C</sub> / β. Use uma folga de 2 a 10 vezes, porque o β varia muito de peça
   para peça.
3. R<sub>B</sub> = (V<sub>pino</sub> − 0,7) / I<sub>B</sub>.

Para 9 mA com β = 100: I<sub>B</sub> mínima = 0,09 mA; com folga, ~0,4 mA; R<sub>B</sub> = 4,3 / 0,43 mA = 10 kΩ.

:::erro-comum Base sem resistor
Ligar a base direto no pino é ligar um diodo direto na fonte: a corrente só é limitada pelo pino, que pode queimar.
Sempre há um resistor de base.
:::

:::quiz
Um transistor com β = 200 precisa conduzir 100 mA saturado. A corrente mínima de base é:
- [x] 0,5 mA
- [ ] 20 mA
- [ ] 2 mA
---
I<sub>B</sub> = 100 / 200 = 0,5 mA. Na prática use 2 a 5 vezes isso para garantir a saturação.
:::
