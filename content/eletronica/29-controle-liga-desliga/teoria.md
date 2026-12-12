O jeito mais simples de seguir uma linha é o **controle liga/desliga** (bang-bang): o sensor diz "estou no preto" ou
"estou no branco", e o robô vira todo para um lado ou todo para o outro. Não há meio-termo.

## Um sensor: seguir a borda

Com um sensor só, o robô segue a **borda** da fita: no preto vira para fora, no branco volta. Ele anda em zigue-zague,
sempre cruzando a borda.

:::robo
```arduino
#include <Robo.h>

void setup() {
  robo.iniciar();
}

void loop() {
  if (robo.naLinha(2)) robo.motores(60, 150);  // no preto: para a esquerda
  else robo.motores(150, 60);                  // no branco: para a direita
  delay(5);
}
```
```arena
arena 200 80
inicio 10 43 0
linha 10 40 190 40
tempo 12s
objetivo linha 80
```
:::

## Dois sensores: a linha no meio

Com um sensor de cada lado da fita, o robô sabe para **que lado** a linha escapou: o sensor que enxergou o preto é o
lado para onde ele deve virar. Enquanto nenhum enxerga, vai em frente.

| Esquerdo | Direito | Ação |
| --- | --- | --- |
| branco | branco | em frente |
| preto | branco | vira para a esquerda |
| branco | preto | vira para a direita |
| preto | preto | cruzamento (decida!) |

:::nota Por que o zigue-zague
O liga/desliga só sabe corrigir com força total. Perto da linha a correção é grande demais, o robô passa do ponto e
corrige para o outro lado. A próxima lição troca o "tudo ou nada" por uma correção **proporcional** ao erro.
:::

:::quiz
Seguindo com dois sensores pela tabela acima, o robô chega a um cruzamento em T (os dois sensores no preto). O que ele faz?
- [x] segue em frente
- [ ] vira para a esquerda
- [ ] para
---
"Os dois no preto" cai no `else`: em frente. Para virar no cruzamento, o programa precisa de mais um estado.
:::
