Os pinos **A0 a A5** medem tensão. O conversor analógico-digital (ADC) do Uno tem **10 bits**: `analogRead(A0)` devolve
um número de **0** (0 V) a **1023** (5 V).

- tensão = leitura × 5,0 / 1023;
- cada passo vale uns 4,9 mV;
- a leitura leva uns 100 µs.

Um **potenciômetro** com as pontas em 5 V e no terra e o cursor no A0 é um divisor de tensão (lição "Divisor de
tensão"): girar muda a tensão no cursor.

:::arduino
Gire o potenciômetro (a faixa embaixo dele) e acompanhe a serial.
```arduino
void setup() {
  Serial.begin(9600);
}

void loop() {
  int leitura = analogRead(A0);
  float volts = leitura * 5.0 / 1023;
  Serial.print(leitura);
  Serial.print(" -> ");
  Serial.print(volts);
  Serial.println(" V");
  delay(300);
}
```
```componentes
pot A0
```
:::


:::erro-comum Divisão inteira
`leitura * 5 / 1023` é conta de **inteiros**: 512 × 5 / 1023 = 2 (não 2,5). Escreva `5.0` para a conta ser em
`float`.
:::

## map

`map(x, deMin, deMax, paraMin, paraMax)` faz a regra de três **com inteiros**, sem limitar o resultado:

```arduino
int brilho = map(analogRead(A0), 0, 1023, 0, 255);
int angulo = map(analogRead(A0), 0, 1023, 0, 180);
```

:::executar
O `map` corta as casas decimais: só 1023 chega a 4.
```arduino
void setup() {
  Serial.begin(9600);
  int valores[] = {0, 100, 512, 1000, 1023};
  for (int v : valores) {
    Serial.print(v);
    Serial.print(" -> ");
    Serial.println(map(v, 0, 1023, 0, 4));
  }
}

void loop() {
}
```
:::


## Sensores que dão tensão

- **LM35** (temperatura): 10 mV por °C. Graus = leitura × 500,0 / 1024.
- **LDR** (luz) num divisor com 10 kΩ: mais luz, resistência menor, tensão maior no pino.

:::quiz
Um LM35 dá leitura 61. Qual a temperatura, mais ou menos?
- [ ] 12 °C
- [x] 30 °C
- [ ] 61 °C
---
61 × 500 / 1024 ≈ 29,8 °C.
:::
