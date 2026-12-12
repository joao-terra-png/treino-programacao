O Uno não tem saída analógica de verdade: os pinos marcados com **~** (3, 5, 6, 9, 10 e 11) fazem **PWM** (lição
"PWM"). `analogWrite(pino, valor)` liga e desliga o pino centenas de vezes por segundo, com o ciclo de trabalho
valor / 255:

- `analogWrite(9, 0)` = sempre desligado; `255` = sempre ligado;
- `127` = metade do tempo: o LED parece ter metade do brilho e um motor gira mais devagar.

:::arduino
Gire o potenciômetro: o brilho acompanha.
```arduino
void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  analogWrite(9, analogRead(A0) / 4);   // 0..1023 -> 0..255
  delay(30);
}
```
```componentes
pot A0
led D9 amarelo
```
:::


## Efeitos com laços

Mudar o brilho em passos pequenos dá a impressão de luz contínua:

:::arduino
Acender e apagar devagar ("respiração").
```arduino
void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  for (int b = 0; b <= 255; b += 5) { analogWrite(9, b); delay(15); }
  for (int b = 255; b >= 0; b -= 5) { analogWrite(9, b); delay(15); }
}
```
```componentes
led D9 azul
```
:::


## LED RGB

Um LED RGB tem três LEDs (vermelho, verde e azul) num só. Com PWM nos três, a mistura dá qualquer cor:

:::arduino
```arduino
void cor(int r, int g, int b) {
  analogWrite(9, r);
  analogWrite(10, g);
  analogWrite(11, b);
}

void setup() {
  for (int p = 9; p <= 11; p++) pinMode(p, OUTPUT);
}

void loop() {
  cor(255, 0, 0);   delay(700);
  cor(255, 120, 0); delay(700);
  cor(0, 200, 80);  delay(700);
  cor(80, 0, 255);  delay(700);
}
```
```componentes
rgb D9 D10 D11
```
:::


:::erro-comum analogWrite num pino sem ~
Nos pinos sem PWM (2, 4, 7, 8, 12, 13), `analogWrite` só liga (≥ 128) ou desliga. O simulador aceita PWM em qualquer
pino, mas na placa de verdade use os pinos com ~.
:::

:::quiz
`analogWrite(9, 64)` deixa o pino ligado em que fração do tempo?
- [x] Cerca de 25%
- [ ] Cerca de 64%
- [ ] Cerca de 50%
---
64 / 255 ≈ 0,25.
:::
