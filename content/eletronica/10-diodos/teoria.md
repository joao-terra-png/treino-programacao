O **diodo** deixa a corrente passar num sentido só, do **anodo** para o **catodo** (a faixa no corpo marca o
catodo).

- **Polarizado diretamente** (anodo mais positivo): conduz, e fica com uma tensão quase fixa de **≈ 0,7 V** (diodo de
  silício).
- **Polarizado reversamente**: não conduz (como uma chave aberta).

É o mesmo modelo de queda constante que usamos para o LED (que é um diodo com uma queda maior).

:::eletrico pecas=D,R,V,W,G
5 V, diodo e 1 kΩ: (5 − 0,7) / 1k = 4,3 mA. Apague o diodo e desenhe-o ao contrário (arrastando de baixo para cima,
ou da direita para a esquerda): a corrente some.
```circuito
V V1 4,4 4,12 5
G 4,12
D D1 4,4 12,4
R R1 12,4 12,12 1k
W 12,12 4,12
```
:::

## Para que serve

- **Proteção contra inversão**: um diodo em série com a alimentação impede que a bateria ligada ao contrário estrague
  o circuito.
- **Retificação**: transformar corrente alternada em contínua (as fontes de celular começam com uma ponte de diodos).
- **Diodo de roda livre** em paralelo com relés e motores (tópico anterior).
- **Portas lógicas com diodos**: a saída fica alta se qualquer entrada estiver alta (uma porta OU).

:::eletrico pecas=D,R,V,W,G,N
Uma porta OU com diodos: VA = 5 V e VB = 0 V. A saída fica em 4,3 V (alta). Clique em VA, mude para 0 V, e a saída
cai para 0.
```circuito
G 4,12
V VA 4,4 4,12 5
D D1 4,4 10,4
N Saida 10,4
R R1 10,4 10,12 1k
D D2 16,4 10,4
V VB 16,4 16,12 0
W 4,12 10,12
W 10,12 16,12
```
:::

:::nota O modelo é uma aproximação
O diodo real tem uma curva exponencial: a "queda de 0,7 V" varia um pouco com a corrente (0,6 a 0,8 V) e com a
temperatura. Para as contas de bancada, a queda constante basta. Diodos Schottky caem uns 0,3 V.
:::

:::quiz
Três diodos de silício em série com 1 kΩ e 5 V. A corrente é:
- [ ] 5 mA
- [x] 2,9 mA
- [ ] 0 (diodos em série não conduzem)
---
Os três somam 2,1 V: (5 − 2,1) / 1000 = 2,9 mA.
:::
