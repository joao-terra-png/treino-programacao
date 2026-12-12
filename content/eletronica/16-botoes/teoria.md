Um pino de entrada lê **HIGH** ou **LOW** com `digitalRead(pino)`. Para um botão, lembre da lição de pull-up: o pino não
pode ficar solto. O Uno tem resistores de pull-up **internos**, ligados com `pinMode(pino, INPUT_PULLUP)`:

- botão entre o pino e o **terra**;
- **solto** lê HIGH; **apertado** lê LOW (lógica invertida).

:::arduino
Segure o botão (com o mouse, o dedo ou a barra de espaço) e veja o LED acender.
```arduino
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {   // apertado
    digitalWrite(8, HIGH);
  } else {
    digitalWrite(8, LOW);
  }
}
```
```componentes
botao D2
led D8 verde
```
:::


## Estado × borda

"Enquanto apertado" usa o **estado** do botão. Para "a cada toque" você precisa da **borda**: o instante em que a
leitura **muda** de HIGH para LOW. Guarde a leitura anterior:

```arduino
int anterior = HIGH;

void loop() {
  int agora = digitalRead(2);
  if (anterior == HIGH && agora == LOW) {
    // acabou de apertar: acontece uma vez por toque
  }
  anterior = agora;
}
```

## Repique (bounce)

O contato de metal de um botão **quica** ao fechar: durante alguns milissegundos ele abre e fecha várias vezes. O loop
roda tão rápido que vê cada quique como um toque. O **debounce** aceita uma mudança só depois de ela ficar **estável**
por um tempo (20 a 50 ms):

```arduino
if (agora != lida) { lida = agora; mudou = millis(); }
if (millis() - mudou >= 50 && lida != estavel) {
  estavel = lida;          // mudança aceita
}
```

:::erro-comum Botão sem pull-up
Com `pinMode(2, INPUT)` e o botão ligado só ao terra, o pino fica **flutuando** quando solto e lê valores aleatórios. Use
`INPUT_PULLUP` (ou um resistor externo de 10 kΩ). No simulador, um pino flutuando lê LOW.
:::

:::quiz
Com `INPUT_PULLUP`, o que `digitalRead` devolve com o botão **apertado**?
- [ ] HIGH
- [x] LOW
- [ ] Depende do resistor
---
O botão liga o pino ao terra: 0 V, LOW.
:::
