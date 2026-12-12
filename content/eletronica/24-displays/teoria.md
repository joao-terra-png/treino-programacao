## LCD 16x2

O LCD de 16 colunas e 2 linhas (com o controlador HD44780) usa 6 pinos no modo de 4 bits: **RS**, **E** e **D4–D7**. A
biblioteca `LiquidCrystal` recebe os pinos nessa ordem:

```arduino
#include <LiquidCrystal.h>

LiquidCrystal lcd(12, 11, 5, 4, 3, 2);   // RS, E, D4, D5, D6, D7
```

| Função | O que faz |
| --- | --- |
| `lcd.begin(16, 2)` | inicia o display |
| `lcd.print(x)` | escreve texto ou número onde está o cursor |
| `lcd.setCursor(coluna, linha)` | move o cursor (0 a 15, 0 a 1) |
| `lcd.clear()` | apaga tudo e volta para (0, 0) (leva uns 2 ms) |

:::arduino
Mexa na temperatura. Os espaços depois do "C" apagam restos de números mais compridos.
```arduino
#include <LiquidCrystal.h>

LiquidCrystal lcd(12, 11, 5, 4, 3, 2);

void setup() {
  lcd.begin(16, 2);
  lcd.print("Temperatura:");
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1024;
  lcd.setCursor(0, 1);
  lcd.print(graus, 1);
  lcd.print(" C   ");
  delay(500);
}
```
```componentes
temperatura A0
lcd D12 D11 D5 D4 D3 D2
```
:::


:::erro-comum Restos de texto
Escrever "9" onde estava "10" deixa "90" na tela: o LCD só troca os caracteres escritos. Apague com espaços no fim ou
com `clear()` (mas `clear()` a cada volta rápida faz a tela piscar).
:::

## Display de 7 segmentos

Sete LEDs em forma de 8 (a, b, c, d, e, f, g). No **catodo comum**, HIGH acende o segmento. Cada dígito é um padrão de
7 bits, guardado numa tabela:

```
 aaa
f   b
 ggg
e   c
 ddd
```

:::arduino
Segmento a no pino 2 até g no pino 8. É o mesmo decodificador da trilha de AOC, em software.
```arduino
const byte DIGITOS[10] = {
  0b1111110, 0b0110000, 0b1101101, 0b1111001, 0b0110011,
  0b1011011, 0b1011111, 0b1110000, 0b1111111, 0b1111011,
};

void mostrar(int d) {
  for (int i = 0; i < 7; i++) digitalWrite(2 + i, bitRead(DIGITOS[d], 6 - i));
}

void setup() {
  for (int p = 2; p <= 8; p++) pinMode(p, OUTPUT);
}

void loop() {
  for (int d = 0; d < 10; d++) { mostrar(d); delay(500); }
}
```
```componentes
seg7 D2 D3 D4 D5 D6 D7 D8
```
:::


:::quiz
Quais segmentos acendem para o dígito 1?
- [ ] a e b
- [x] b e c
- [ ] e e f
---
O 1 é a barra da direita: b (em cima) e c (embaixo).
:::
