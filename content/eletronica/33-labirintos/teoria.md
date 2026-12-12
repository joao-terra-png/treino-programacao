Num labirinto de casas iguais (aqui, 40 cm), o robô pensa **casa a casa**: em cada uma, decide para onde ir e anda
exatamente uma casa com a odometria.

## Sem o mapa: seguir uma parede

A **regra da mão esquerda**: mantenha a mão esquerda encostada na parede e ande. Em cada casa, prefira a esquerda;
senão, em frente; senão, a direita; senão, volte. Em labirintos sem "ilhas" (as paredes todas ligadas à borda), ela
sempre chega à saída, mas não pelo caminho mais curto.

Com um ultrassom só na frente, olhar para um lado é **girar e medir**:

:::robo
```arduino
#include <Robo.h>

bool livre() { return robo.distancia() > 25; }

void setup() {
  robo.iniciar();
}

void loop() {
  robo.girar(90);            // olha para a esquerda
  if (!livre()) {
    robo.girar(-90);         // em frente
    if (!livre()) {
      robo.girar(-90);       // direita
      if (!livre()) robo.girar(-90);  // volta
    }
  }
  robo.andar(40);
}
```
```arena
arena 160 120
inicio 20 20 0
parede 40 0 40 80
parede 40 80 80 80
parede 120 80 160 80
parede 80 0 80 80
parede 120 40 120 120
chegada 140 20 12
tempo 40s
objetivo chegar
```
:::

## Com o mapa: busca em largura

Quando o mapa é conhecido (ou o robô já explorou o labirinto uma vez), o caminho mais curto sai da **busca em
largura** (BFS, da trilha de AED): cada casa é um vértice, e duas casas vizinhas sem parede entre elas são uma aresta.
Rodando a BFS **a partir da chegada**, cada casa fica com a distância até ela; da largada, basta andar sempre para a
vizinha com distância um a menos.

```
dist:  4 5 6 7        a largada (0,0) tem 4: 0,0 → 1,0 → 1,1 → …
       3 4 1 2        cada passo desce 1 até chegar ao 0
       2 1 0 3
```

Guardar as paredes de cada casa num número é prático: um bit por direção (1 = norte, 2 = leste, 4 = sul, 8 = oeste),
e `paredes & (1 << d)` diz se há parede na direção `d`.

:::quiz
A regra da mão esquerda sempre acha a saída em labirintos…
- [x] cujas paredes estão todas ligadas à borda
- [ ] com qualquer formato
- [ ] só se a saída estiver à esquerda
---
Seguindo uma parede, o robô percorre todo o "contorno" daquele pedaço de parede. Se a saída está numa ilha (paredes
soltas no meio), ele pode dar voltas sem nunca chegar.
:::
