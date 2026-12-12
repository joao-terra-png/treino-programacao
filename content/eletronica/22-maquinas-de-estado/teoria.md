Muitos aparelhos são **máquinas de estado**: estão sempre em um estado (verde, amarelo, vermelho), e **eventos** (o tempo
passou, um botão, um comando) levam de um estado a outro. Em C++, um `enum` dá nome aos estados e um `switch` decide o
que fazer em cada um:

```arduino
enum Estado { VERDE, AMARELO, VERMELHO };
Estado estado = VERDE;
unsigned long desde = 0;      // quando entrou no estado atual

void loop() {
  unsigned long t = millis() - desde;
  switch (estado) {
    case VERDE:    if (t >= 3000) mudar(AMARELO);  break;
    case AMARELO:  if (t >= 1000) mudar(VERMELHO); break;
    case VERMELHO: if (t >= 3000) mudar(VERDE);    break;
  }
}
```

Com `millis()` no lugar de `delay`, a máquina continua atenta a botões e comandos em qualquer estado.

:::arduino
Semáforo com botão de pedestre: fica verde até alguém apertar.
```arduino
enum Estado { VERDE, AMARELO, VERMELHO };
Estado estado = VERDE;
unsigned long desde = 0;
bool pedido = false;

void luzes(int r, int a, int g) {
  digitalWrite(12, r); digitalWrite(11, a); digitalWrite(10, g);
}

void mudar(Estado e) {
  estado = e;
  desde = millis();
  if (e == VERDE) luzes(LOW, LOW, HIGH);
  if (e == AMARELO) luzes(LOW, HIGH, LOW);
  if (e == VERMELHO) luzes(HIGH, LOW, LOW);
}

void setup() {
  for (int p = 10; p <= 12; p++) pinMode(p, OUTPUT);
  pinMode(2, INPUT_PULLUP);
  mudar(VERDE);
}

void loop() {
  unsigned long t = millis() - desde;
  switch (estado) {
    case VERDE:
      if (digitalRead(2) == LOW) pedido = true;
      if (pedido && t >= 2000) { pedido = false; mudar(AMARELO); }
      break;
    case AMARELO:
      if (t >= 1000) mudar(VERMELHO);
      break;
    case VERMELHO:
      if (t >= 3000) mudar(VERDE);
      break;
  }
}
```
```componentes
led D12 vermelho
led D11 amarelo
led D10 verde
botao D2
```
:::


## Desenhe antes de programar

Liste os estados, e para cada um: o que fica ligado e que eventos levam a qual estado. Uma tabela basta:

| Estado | Saídas | Evento → próximo |
| --- | --- | --- |
| Verde | verde aceso | pedido e 2 s → Amarelo |
| Amarelo | amarelo aceso | 1 s → Vermelho |
| Vermelho | vermelho aceso | 3 s → Verde |

É a mesma ideia das máquinas de estados da trilha de AOC, agora em software.

:::quiz
Por que guardar o instante em que entrou no estado (`desde`)?
- [ ] Para o `delay` funcionar.
- [x] Para cada estado medir o próprio tempo sem parar o loop.
- [ ] Porque o `switch` exige.
---
Com `millis() - desde`, cada estado sabe há quanto tempo está ativo e o loop continua rodando.
:::
