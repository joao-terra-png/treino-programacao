`delay(1000)` **congela** o Arduino por 1 s: nada é lido, nenhum outro LED muda, botões apertados nesse tempo passam
despercebidos. Para fazer várias coisas "ao mesmo tempo", troque o "espera e faz" por "**já deu a hora? então faz**":

```arduino
unsigned long ultimo = 0;

void loop() {
  if (millis() - ultimo >= 500) {   // passaram 500 ms desde a última vez
    ultimo += 500;
    // faz a tarefa
  }
  // o loop continua livre para o resto
}
```

`millis()` devolve os milissegundos desde que a placa ligou, como `unsigned long`. O loop agora dá milhares de voltas
por segundo e cada tarefa confere se chegou a vez dela.

:::arduino
Dois ritmos e um botão que responde na hora. Experimente trocar um dos `if` por `delay` e aperte o botão.
```arduino
unsigned long t13 = 0, t12 = 0;
bool e13 = false, e12 = false;

void setup() {
  pinMode(13, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  unsigned long agora = millis();
  if (agora - t13 >= 500) { t13 += 500; e13 = !e13; digitalWrite(13, e13); }
  if (agora - t12 >= 170) { t12 += 170; e12 = !e12; digitalWrite(12, e12); }
  digitalWrite(8, digitalRead(2) == LOW);   // responde na hora
}
```
```componentes
led D13 vermelho
led D12 amarelo
botao D2
led D8 verde
```
:::


:::erro-comum Comparar com millis() > fim
`if (millis() > fim)` quebra quando `millis()` dá a volta (depois de uns 49 dias, passa de 4 294 967 295 e volta a 0).
`millis() - inicio >= intervalo` com `unsigned long` continua certo mesmo na volta.
:::

## Somar o intervalo ou guardar millis()?

- `ultimo += 500` mantém o ritmo exato (se uma volta atrasar 3 ms, a próxima compensa);
- `ultimo = millis()` recomeça a contagem de agora (bom para "2 s depois do último aperto").

:::quiz
Um LED que pisca com `delay(1000)` e um botão lido no mesmo loop: no pior caso, quanto tempo o botão demora para ser
percebido?
- [ ] Na hora
- [ ] 500 ms
- [x] Até 1 s (ou mais, se houver vários delays)
---
Durante o `delay` o loop não roda; o botão só é lido quando ele termina.
:::
