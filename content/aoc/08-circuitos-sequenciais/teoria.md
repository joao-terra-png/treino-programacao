Um circuito **sequencial** tem **memória**: a saída depende das entradas de agora **e do que aconteceu antes**.
O truque é a **realimentação**: a saída de uma porta volta para a entrada de outra. É com isso que se guardam os
bits dos registradores, dos contadores e das máquinas de estados.

## Latch SR

Duas portas NOR, cada uma alimentando a outra, guardam um bit `Q` (e o seu complemento `Q'`):

- `S = 1` (set): liga `Q`;
- `R = 1` (reset): desliga `Q`;
- `S = R = 0`: **mantém** o que estava — é a memória;
- `S = R = 1`: proibido (as duas saídas vão a 0 e, ao soltar, o resultado é imprevisível).

:::visualizar latch-sr
Cada coluna da linha do tempo é um instante. Veja o `Q` continuar ligado nos `00` depois de um `10`, e o
problema do `11` no fim.
:::

Um **latch D** troca as duas entradas por uma só, `D`, mais um sinal de **habilitação**: enquanto ele está
ativo, `Q` segue `D`; quando desliga, `Q` congela.

## Flip-flop D e o clock

Num processador, tudo muda no ritmo de um **clock**, um sinal que sobe e desce sem parar. O **flip-flop D** só
olha `D` no instante em que o clock **sobe** (a borda de subida) e copia para `Q`; no resto do tempo, `Q` não
muda, mesmo que `D` mude. Isso evita que um valor "atravesse" vários circuitos no mesmo ciclo.

:::visualizar flip-flop-d
Cada coluna é uma borda de subida. `Q` só muda nelas.
:::

O **diagrama de tempo** (ou de formas de onda) mostra os sinais ao longo do tempo, um embaixo do outro, como as
linhas do tempo destas visualizações. É assim que se depura um circuito sequencial no simulador da DE0-CV.

:::quiz
Um flip-flop D tem `Q = 0`. Entre duas bordas de subida, `D` vai de 0 a 1 e volta a 0. O que acontece com `Q` na
próxima borda?
- [x] Continua 0
- [ ] Vira 1
- [ ] Fica indefinido
---
Na borda, `D` vale 0 de novo; o pulso no meio do ciclo não foi visto. Só o valor de `D` no instante da borda
importa.
:::

## Registradores e registrador de deslocamento

Um **registrador** de `n` bits é `n` flip-flops com o mesmo clock: guarda um número inteiro a cada ciclo. Os 32
registradores do RISC-V são isso. Ligando a saída de cada flip-flop na entrada do próximo, temos um
**registrador de deslocamento**: a cada clock os bits andam uma posição. Serve para converter serial ↔
paralelo (como numa porta serial) e multiplicar/dividir por 2.

:::visualizar registrador-deslocamento
Os bits entram por Q0 e saem por Q3, um por pulso.
:::

## Contadores

Um **contador** é um registrador cuja próxima entrada é ele mesmo **+ 1**. Em binário, `Q0` troca a cada pulso,
`Q1` a cada dois, `Q2` a cada quatro: cada bit troca quando todos os de baixo eram 1. Um contador de módulo `m`
volta a 0 depois de `m − 1` (o módulo 10 conta os dígitos de um relógio).

:::visualizar contador-binario
```entrada
4 12 10
```
Um contador de 4 bits que conta de 0 a 9 (módulo 10). Veja a frequência de cada bit na linha do tempo.
:::

:::nota Dividindo o clock
O bit `Qk` de um contador troca a cada `2ᵏ` pulsos: ele tem metade da frequência do bit anterior. É o
**divisor de clock** que os labs usam para piscar um LED a 1 Hz a partir do clock de 50 MHz da placa.
:::
