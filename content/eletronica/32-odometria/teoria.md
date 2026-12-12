**Odometria** é estimar onde o robô está somando o quanto cada roda andou. Os encoders contam bordas: neste robô a
roda tem 6,5 cm de diâmetro e o disco tem 20 furos lidos nas duas bordas (40 por volta), então

```
cm por pulso = π · 6,5 / 40 ≈ 0,51
```

Com a distância de cada roda (dE e dD) e a bitola (12 cm, a distância entre as rodas):

```
andou   = (dE + dD) / 2
virou   = (dD − dE) / bitola      (em radianos; positivo = para a esquerda)
```

`robo.andar(cm)` e `robo.girar(graus)` fazem exatamente isso: ligam os motores, contam os pulsos até o alvo e
desaceleram no fim.

:::robo
Um retângulo de 60 × 30 cm. Veja no replay como o robô termina perto (mas não exatamente) de onde começou.
```arduino
#include <Robo.h>

void setup() {
  Serial.begin(9600);
  robo.iniciar();
  for (int i = 0; i < 2; i++) {
    robo.andar(60);
    robo.girar(90);
    robo.andar(30);
    robo.girar(90);
  }
  Serial.print("pulsos: ");
  Serial.print(robo.pulsosEsq());
  Serial.print(" e ");
  Serial.println(robo.pulsosDir());
}

void loop() {}
```
```arena
arena 200 120
inicio 40 30 0
tempo 20s
objetivo posicao 40 30 3
objetivo angulo 0 5
```
:::

## O erro que se acumula

Cada pulso vale meio centímetro: um giro de 90° para no pulso mais perto e erra um ou dois graus. Um grau de erro no
começo de uma reta de 1 m desvia 1,7 cm no fim. As rodas também patinam (numa batida, o encoder conta e o robô não sai
do lugar). Por isso robôs de verdade **corrigem a odometria** com referências: uma parede na frente, uma linha no chão.

:::nota Encoder não sabe o sentido
Um disco com furos e um sensor só conta pulsos, não sabe se a roda foi para a frente ou para trás. A `Robo.h` usa o
sinal do último comando do motor; encoders de quadratura (dois sensores defasados) descobrem o sentido sozinhos.
:::

:::quiz
Para girar 90° no lugar, quanto cada roda anda?
- [ ] 12 cm
- [x] uns 9,4 cm (um quarto da volta de um círculo de 12 cm de diâmetro)
- [ ] 6,5 cm
---
Girando no lugar, cada roda descreve um círculo com diâmetro igual à bitola: π · 12 / 4 ≈ 9,4 cm, uns 18 pulsos.
:::
