Com vários LEDs, escrever um `digitalWrite` por linha fica longo e fácil de errar. Os **vetores** e os **laços** de C
resolvem: guarde os números dos pinos num vetor e percorra com `for`.

```arduino
const int LEDS[] = {2, 3, 4, 5};
const int N = 4;

void setup() {
  for (int i = 0; i < N; i++) pinMode(LEDS[i], OUTPUT);
}
```

:::arduino
A luz corre pelos quatro LEDs. Troque a ordem do vetor e veja a sequência mudar.
```arduino
const int LEDS[] = {2, 3, 4, 5};

void setup() {
  for (int i = 0; i < 4; i++) pinMode(LEDS[i], OUTPUT);
}

void loop() {
  for (int i = 0; i < 4; i++) {
    digitalWrite(LEDS[i], HIGH);
    delay(120);
    digitalWrite(LEDS[i], LOW);
  }
}
```
```componentes
led D2 vermelho
led D3 amarelo
led D4 verde
led D5 azul
```
:::


## Funções deixam o loop legível

Um padrão que se repete vira função. Em Morse, por exemplo, cada sinal é "acende por um tempo, apaga por 200 ms":

```arduino
void sinal(int ms) {
  digitalWrite(13, HIGH);
  delay(ms);
  digitalWrite(13, LOW);
  delay(200);
}
```

## Números em binário nos LEDs

Quatro LEDs mostram um número de 0 a 15: cada LED é um **bit**. `bitRead(n, b)` devolve o bit `b` de `n` (0 é o menos
significativo), o mesmo que `(n >> b) & 1`.

:::arduino
O pino 2 é o bit 0. A contagem vai de 0 a 15 e recomeça.
```arduino
int n = 0;

void setup() {
  for (int p = 2; p <= 5; p++) pinMode(p, OUTPUT);
}

void loop() {
  for (int b = 0; b < 4; b++) digitalWrite(2 + b, bitRead(n, b));
  delay(400);
  n = (n + 1) % 16;
}
```
```componentes
led D5 vermelho
led D4 vermelho
led D3 vermelho
led D2 vermelho
```
:::


:::quiz
Com o pino 2 no bit 0 e o 5 no bit 3, quais LEDs acendem para n = 6?
- [ ] 2 e 3
- [x] 3 e 4
- [ ] 4 e 5
---
6 = 0110 em binário: bits 1 e 2, nos pinos 3 e 4.
:::

:::nota Quantos LEDs um pino aguenta
Cada pino aguenta uns 20 mA e o chip todo uns 200 mA. Para muitos LEDs (ou LEDs fortes), use um transistor como chave
(lição "Transistor como chave") ou um registrador de deslocamento como o 74HC595.
:::
