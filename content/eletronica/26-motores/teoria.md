Um motor DC puxa muito mais corrente do que um pino aguenta e precisa girar nos **dois sentidos**. A **ponte H**
(L298N, L293D, TB6612…) resolve: quatro chaves (transistores) que ligam o motor ao + e ao − em qualquer sentido, e
entradas lógicas para o Arduino comandar.

| EN (PWM) | IN1 | IN2 | Motor |
| --- | --- | --- | --- |
| 0 | – | – | parado (solto) |
| v | HIGH | LOW | frente, velocidade v |
| v | LOW | HIGH | ré, velocidade v |
| v | HIGH | HIGH | freado |

:::arduino
O potenciômetro é um acelerador com marcha a ré: o meio para.
```arduino
const int EN = 5, IN1 = 6, IN2 = 7;

void setup() {
  pinMode(EN, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
}

void loop() {
  int v = analogRead(A0) - 512;      // meio do potenciômetro = parado
  digitalWrite(IN1, v > 0);
  digitalWrite(IN2, v < 0);
  analogWrite(EN, constrain(abs(v) / 2, 0, 255));
  delay(20);
}
```
```componentes
motor D5 D6 D7
pot A0
```
:::


## Robô de duas rodas

Dois motores, cada um na sua metade da ponte H. Andar para a frente = os dois para a frente; **girar no lugar** = um
para a frente e o outro para trás; **curva** = um mais rápido que o outro.

:::erro-comum Motor ligado direto no pino
Mesmo um motorzinho puxa centenas de mA e, ao desligar, gera picos de tensão (a bobina é um indutor: lição "Capacitores
e carga RC"). Ligado direto, ele queima o pino. Sempre use um driver (ponte H ou transistor com diodo de roda livre).
:::

:::nota Rampa de aceleração
Partir de 0 para a velocidade máxima de uma vez puxa um pico de corrente que pode reiniciar o Arduino. Aumente o PWM em
passos (uma rampa).
:::

:::quiz
EN = 200, IN1 = LOW, IN2 = HIGH. O motor…
- [ ] gira para a frente
- [x] gira para trás
- [ ] fica freado
---
IN1 baixo e IN2 alto: sentido contrário (ré), com 200/255 da velocidade.
:::
