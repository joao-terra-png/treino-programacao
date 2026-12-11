Um circuito elétrico é um caminho fechado por onde as cargas andam. Três grandezas descrevem quase tudo o que
acontece nele:

| Grandeza | O que é | Unidade | Analogia com água |
|---|---|---|---|
| **Tensão** (V) | a "pressão" que empurra as cargas, sempre **entre dois pontos** | volt (V) | diferença de altura entre duas caixas-d'água |
| **Corrente** (I) | quantas cargas passam por segundo num ponto | ampère (A) | litros por segundo no cano |
| **Resistência** (R) | o quanto a peça dificulta a passagem | ohm (Ω) | um cano mais fino |

Na eletrônica os valores costumam ser pequenos ou grandes, então os prefixos aparecem o tempo todo:
**m** (mili, ÷1000: 20 mA = 0,02 A), **µ** (micro, ÷1 000 000), **k** (quilo, ×1000: 4,7 kΩ = 4700 Ω) e
**M** (mega, ×1 000 000). Nos resistores, a letra também faz o papel da vírgula: **4k7** = 4,7 kΩ.

## A lei de Ohm

Num resistor, a corrente é proporcional à tensão:

**V = R · I**, ou seja, **I = V / R** e **R = V / I**.

Dobrou a tensão, dobra a corrente; dobrou a resistência, a corrente cai pela metade.

:::eletrico pecas=R,V,W,G
Uma fonte de 9 V e um resistor de 1 kΩ: I = 9 / 1000 = 9 mA. Clique no resistor para ver a corrente no
multímetro e troque o valor dele (`470`, `2k2`, `10k`). A cor dos fios mostra a tensão: verde é mais alto, cinza é
0 V (o **terra**, a referência das medidas). Os pontos amarelos andam no sentido da corrente.
```circuito
V V1 4,4 4,12 9
G 4,12
W 4,4 12,4
R R1 12,4 12,12 1k
W 12,12 4,12
```
:::

:::nota Sentido da corrente
Por convenção, a corrente sai do **+** da fonte, passa pelo circuito e volta pelo **−**. (Os elétrons andam ao
contrário, mas todas as contas usam a convenção.)
:::

## Como usar o simulador

- Escolha uma peça na barra e **arraste** de um ponto da grade a outro. Fios ligam pontas com pontas: um fio que
  passa por cima de outro, sem terminar nele, não se liga.
- **Selecionar** e clique numa peça: tensão, corrente e potência; mude o valor ali mesmo. Delete apaga.
- **Ponta de prova**: clique em dois pontos e veja a tensão entre eles, como as pontas vermelha e preta do
  multímetro.
- Todo circuito precisa de um **terra** (0 V); as tensões dos rótulos são medidas em relação a ele.

O simulador está também em [Simulador de circuitos](#/circuitos), sem as restrições da lição.

:::quiz
Uma fonte de 12 V ligada num resistor de 4 kΩ. Qual a corrente?
- [ ] 48 mA
- [x] 3 mA
- [ ] 0,3 A
---
I = V / R = 12 / 4000 = 0,003 A = 3 mA.
:::

:::erro-comum Esquecer os prefixos
2,2 kΩ não é 2,2 Ω. Na conta, passe tudo para a unidade base (2200 Ω, 0,015 A) ou mantenha o par certo: volts
divididos por **quilo-ohms** dão **mili-ampères** (12 V / 4 kΩ = 3 mA).
:::
