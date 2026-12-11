A **protoboard** (ou *breadboard*) é a placa de montar circuitos sem solda. Por dentro, tiras de metal ligam os furos
em grupos:

- cada **coluna** tem dois grupos de 5 furos: **a–e** e **f–j**, ligados entre si;
- o **vão do meio** separa os dois grupos (é onde ficam os circuitos integrados, com uma fileira de pernas de cada
  lado);
- as **trilhas de alimentação** (+ vermelha e − azul), em cima e embaixo, correm ao longo da placa.

:::protoboard
Clique num furo para ver todos os furos ligados a ele. Experimente um furo do meio (c5), um da metade de baixo (h5)
e um de uma trilha.
:::

## Montando um LED

Para um LED com resistor:

1. fio do **+** da fonte para a trilha **S+**; fio do **−** para a trilha **S−**;
2. uma perna do resistor na trilha S+ e a outra em, digamos, **a10**;
3. o **anodo** do LED (perna maior) em **b10**, na mesma coluna do resistor, e o **catodo** em **b11**;
4. um fio de **c11** até a trilha S−.

Cada ligação entre peças acontece por estarem no mesmo grupo de furos.

:::erro-comum As duas pernas no mesmo grupo
Um LED com as pernas em c10 e d10 está em **curto**: as duas pernas estão no mesmo grupo, a corrente passa pela tira de
metal e o LED nunca acende. Peças de duas pernas vão em **colunas diferentes** (ou atravessam o vão).
:::

:::nota Trilhas partidas
Em muitas protoboards compridas as trilhas de alimentação são **interrompidas no meio** (a linha vermelha ou azul tem
um espaço). Se a metade direita da placa não funciona, um fio ligando as duas metades resolve. A placa do simulador tem
as trilhas inteiras.
:::

:::quiz
Um circuito integrado de 8 pernas vai sobre o vão do meio. Por quê?
- [ ] Para ficar mais firme
- [x] Para cada perna ficar num grupo diferente de furos
- [ ] Porque o vão é aterrado
---
Sem o vão, as pernas de cima e de baixo da mesma coluna ficariam ligadas (no mesmo grupo a–e), em curto.
:::
