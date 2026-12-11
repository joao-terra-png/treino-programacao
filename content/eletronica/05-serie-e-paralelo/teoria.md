## Série

Peças em **série** ficam uma depois da outra, num caminho só:

- a **corrente** é a mesma em todas;
- as **tensões** se dividem (somam a da fonte);
- a resistência equivalente é a **soma**: R = R1 + R2 + …

:::eletrico pecas=R,V,W,G
100 Ω e 200 Ω em série: R = 300 Ω, I = 9 / 300 = 30 mA nos dois. R1 fica com 3 V e R2 com 6 V (o maior
fica com mais tensão). Clique em cada um.
```circuito
V V1 4,4 4,12 9
G 4,12
R R1 4,4 12,4 100
R R2 12,4 12,12 200
W 12,12 4,12
```
:::

## Paralelo

Peças em **paralelo** ficam lado a lado, ligadas aos mesmos dois pontos:

- a **tensão** é a mesma em todas;
- as **correntes** se dividem (somam a total);
- a resistência equivalente é **menor que a menor delas**: 1/R = 1/R1 + 1/R2 + …

Para dois resistores: **R = (R1 · R2) / (R1 + R2)**. Dois iguais em paralelo dão a metade.

:::eletrico pecas=R,V,W,G
1 kΩ e 2 kΩ em paralelo com 12 V: 12 mA e 6 mA; a fonte entrega 18 mA. Equivalente: 2000/3 ≈ 667 Ω.
```circuito
V V1 4,4 4,12 12
G 4,12
W 4,4 10,4
R R1 10,4 10,12 1k
W 10,4 16,4
R R2 16,4 16,12 2k
W 16,12 10,12
W 10,12 4,12
```
:::

## Misto: resolva por partes

Num circuito misto, ache o equivalente dos paralelos, some com o que está em série, calcule a corrente total e volte
"desmontando": tensão em cada parte, depois a corrente de cada ramo.

:::quiz
Três resistores de 3 kΩ em paralelo equivalem a:
- [ ] 9 kΩ
- [ ] 3 kΩ
- [x] 1 kΩ
---
1/R = 1/3 + 1/3 + 1/3 = 1 (em kΩ): R = 1 kΩ. Iguais em paralelo: o valor dividido pela quantidade.
:::

:::erro-comum Somar resistores em paralelo
Em paralelo as resistências **não** somam: o equivalente fica menor que qualquer uma (são mais caminhos para a
corrente). Somar é só em série.
:::
