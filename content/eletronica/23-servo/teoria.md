Um **servo** (como o SG90) é um motor com engrenagens, um sensor de posição e um controlador: você diz o **ângulo**
(0° a 180°) e ele vai até lá e fica. O sinal é um pulso a cada 20 ms, de 1 ms (0°) a 2 ms (180°); a biblioteca `Servo`
gera isso:

```arduino
#include <Servo.h>

Servo braco;

void setup() {
  braco.attach(9);      // o fio de sinal no pino 9
  braco.write(90);      // vai para 90°
}
```

`write(angulo)` limita a 0–180; `read()` devolve o último ângulo pedido.

:::arduino
A varredura de um radar.
```arduino
#include <Servo.h>

Servo radar;

void setup() {
  radar.attach(9);
}

void loop() {
  for (int a = 0; a <= 180; a += 5) { radar.write(a); delay(25); }
  for (int a = 180; a >= 0; a -= 5) { radar.write(a); delay(25); }
}
```
```componentes
servo D9
```
:::


:::arduino
O servo segue o potenciômetro.
```arduino
#include <Servo.h>

Servo s;

void setup() {
  s.attach(9);
}

void loop() {
  s.write(map(analogRead(A0), 0, 1023, 0, 180));
  delay(20);
}
```
```componentes
pot A0
servo D9
```
:::


:::erro-comum Alimentar o servo pelo 5 V da placa
Um servo puxa centenas de mA ao se mexer. Ligado no 5 V do Arduino pela USB, a tensão cai e a placa reinicia. Use uma
fonte separada para o servo e **ligue os terras** (o da fonte e o do Arduino).
:::

:::quiz
O servo recebe `write(200)`. Para onde ele vai?
- [ ] 200°
- [x] 180°
- [ ] Fica onde está
---
A biblioteca limita o ângulo a 0–180.
:::
