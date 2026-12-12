## Ultrassom (HC-SR04)

O sensor manda um "clique" de ultrassom e mede quanto tempo o eco demora. Para medir:

1. um pulso de **10 µs** no pino **Trig**;
2. o pino **Echo** fica em HIGH pelo tempo de ida e volta do som;
3. `pulseIn(echo, HIGH)` mede esse tempo em µs.

O som anda 343 m/s = 0,0343 cm/µs; ida e volta: distância = tempo × 0,0343 / 2 ≈ **tempo / 58** cm.

:::arduino
Mude a distância na faixa do sensor (2 a 400 cm).
```arduino
void setup() {
  pinMode(7, OUTPUT);   // Trig
  pinMode(6, INPUT);    // Echo
  Serial.begin(9600);
}

void loop() {
  digitalWrite(7, HIGH);
  delayMicroseconds(10);
  digitalWrite(7, LOW);
  long cm = pulseIn(6, HIGH) / 58;
  Serial.print("Distancia: ");
  Serial.print(cm);
  Serial.println(" cm");
  delay(300);
}
```
```componentes
ultrassom D7 D6
```
:::


## Luz e temperatura

- **LDR**: num divisor com 10 kΩ para o terra, mais luz dá tensão maior. Compare a leitura com um limite.
- **LM35**: 10 mV/°C (graus = leitura × 500,0 / 1024).

## Histerese

Um termostato que liga acima de 30 °C e desliga abaixo de 30 °C fica ligando e desligando sem parar quando a
temperatura está perto de 30 (o ruído do sensor basta). Com **dois limites** (liga acima de 30, desliga abaixo de 28),
entre os dois ele **mantém** o que estava fazendo:

:::arduino
Suba e desça a temperatura devagar entre 27 °C e 31 °C e olhe o **Plotter**.
```arduino
bool ligado = false;

void setup() {
  pinMode(7, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1024;
  if (!ligado && graus > 30) ligado = true;
  if (ligado && graus < 28) ligado = false;
  digitalWrite(7, ligado);
  Serial.print("temp:");
  Serial.print(graus);
  Serial.print(" ventilador:");
  Serial.println(ligado ? 35 : 25);
  delay(200);
}
```
```componentes
temperatura A0
led D7 azul
```
:::


:::quiz
O eco do sensor durou 1160 µs. A que distância está o obstáculo?
- [ ] 58 cm
- [x] 20 cm
- [ ] 40 cm
---
1160 / 58 = 20 cm.
:::
