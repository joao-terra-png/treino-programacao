O **capacitor** guarda energia num campo elétrico entre duas placas. A capacitância C (em farads, F) diz quanta carga
ele guarda por volt; na prática aparecem µF e nF.

O que importa no circuito: **a tensão no capacitor não muda de repente**. Ela muda à medida que a corrente o carrega.

- Descarregado, no primeiro instante, ele se comporta como um **fio** (0 V nele).
- Depois de muito tempo em corrente contínua, como um **circuito aberto** (não passa corrente).

## Carga RC

Com um resistor R em série, a tensão sobe numa curva exponencial:

**V<sub>C</sub>(t) = V · (1 − e<sup>−t/τ</sup>)**, com **τ = R · C** (a **constante de tempo**, em segundos).

| tempo | 1 τ | 2 τ | 3 τ | 5 τ |
|---|---|---|---|---|
| carga | 63% | 86% | 95% | > 99% |

A descarga é o espelho: V<sub>C</sub>(t) = V<sub>0</sub> · e<sup>−t/τ</sup> (cai para 37% em 1 τ).

:::eletrico escala=1 pecas=R,C,V,S,W,G,N
1 kΩ e 1 mF: τ = 1 s. Feche **S2** para descarregar pelo outro resistor; abra e feche **S1** para carregar de novo.
Selecione o C1 e ponha a tensão dele no **osciloscópio**.
```circuito
V V1 4,4 4,12 5
G 4,12
S S1 4,4 8,4 fechada
R R1 8,4 14,4 1k
C C1 14,4 14,12 1m
W 14,12 4,12
R R2 14,4 20,4 1k
S S2 20,4 20,12 aberta
W 20,12 14,12
N Vc 14,4
```
:::

Usos: temporizadores (o famoso 555), filtros (próximo assunto: PWM), estabilizar a alimentação (capacitores de
desacoplamento perto dos chips) e "debounce" de botões.

## E o indutor?

O **indutor** (uma bobina, em henrys, H) é o "contrário" do capacitor: **a corrente nele não muda de repente**. Com um
resistor, a corrente sobe com a mesma exponencial, com **τ = L / R**. Em regime permanente ele é um fio.

:::eletrico escala=1 pecas=R,L,V,S,W,G
100 Ω e 100 H (um indutor enorme, para ver devagar): τ = 1 s. Feche a chave e acompanhe a corrente no osciloscópio:
ela sobe até 10 V / 100 Ω = 100 mA.
```circuito
V V1 4,4 4,12 10
G 4,12
S S1 4,4 8,4 aberta
R R1 8,4 14,4 100
L L1 14,4 14,12 100
W 14,12 4,12
```
:::

:::erro-comum Abrir um circuito com indutor
Interromper de repente a corrente de um indutor (um relé, um motor) gera um pico de tensão enorme. Por isso relés e
motores levam um **diodo** em paralelo (o diodo de roda livre), que dá um caminho para essa corrente.
:::

:::quiz
Um capacitor de 100 µF com um resistor de 47 kΩ: em quanto tempo ele chega a uns 99% da fonte?
- [ ] 4,7 s
- [x] cerca de 23,5 s
- [ ] 0,47 s
---
τ = 47 000 · 0,0001 = 4,7 s; 99% leva uns 5 τ = 23,5 s.
:::
