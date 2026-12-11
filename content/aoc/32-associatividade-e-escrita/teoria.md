No mapeamento direto, dois blocos que caem na mesma linha se expulsam um ao outro, mesmo com o resto da cache
vazio. A saída é deixar cada bloco escolher entre **várias** posições.

## Associatividade

- **Mapeamento direto**: cada bloco tem 1 lugar possível (1 via).
- **Associativa de n vias**: as linhas são agrupadas em **conjuntos** de n; o índice escolhe o conjunto e o bloco
  pode ficar em qualquer via dele. A tag é comparada com as n vias ao mesmo tempo.
- **Totalmente associativa**: um conjunto só, com todas as linhas. Qualquer bloco em qualquer lugar; não há bits de
  índice.

Com o mesmo tamanho, dobrar as vias divide os conjuntos por dois: 1 bit a menos de índice e 1 bit a mais de tag.

:::cache tamanho=64 bloco=16 vias=2
Os endereços 0x00 e 0x40 se revezando. Com **2 vias**, os dois cabem no mesmo conjunto: só as duas primeiras falhas
(compulsórias). Troque para **1 via** na barra e veja todos falharem.
```enderecos
0x00 0x40 0x00 0x40 0x00 0x40
```
:::

## Quem sai: a política de substituição

Quando o conjunto está cheio, alguém precisa sair:

- **LRU** (*least recently used*): sai o bloco usado há mais tempo. Aproveita a localidade temporal, mas precisa
  lembrar a ordem de uso.
- **FIFO**: sai o que entrou primeiro, mesmo que tenha sido usado agora há pouco. Mais simples de construir.

:::cache tamanho=32 bloco=16 vias=total LRU
Uma cache totalmente associativa com só 2 blocos e a sequência A B A C A (0x00, 0x10, 0x00, 0x20, 0x00). Com LRU,
quando C chega, quem sai é B (A acabou de ser usado). Troque para **FIFO** e veja A sair no lugar.
```enderecos
0x00 0x10 0x00 0x20 0x00
```
:::

## E as escritas?

Um `sw` que acerta na cache muda o bloco lá dentro. E a memória?

- **Write-through**: escreve na cache **e** na memória toda vez. A memória sempre está certa, mas cada `sw` gasta a
  banda da memória (na prática, um *buffer de escrita* esconde parte disso). Normalmente **não aloca** na escrita: um
  `sw` que falha vai só para a memória.
- **Write-back**: escreve só na cache e marca o bloco como **sujo** (*dirty*). A memória só é atualizada quando um
  bloco sujo é expulso. Várias escritas no mesmo bloco viram uma só. Aloca na escrita (traz o bloco e escreve nele).

:::cache tamanho=64 bloco=16 vias=1 write-back
`E:` é escrita, `L:` é leitura. As três escritas caem no mesmo bloco; ele só volta para a memória uma vez, quando o
`L:0x40` o expulsa. Troque para **write-through** e compare as escritas na memória.
```enderecos
E:0x00 E:0x04 E:0x00 L:0x40 L:0x00
```
:::

:::quiz
Um laço faz 1000 `sw` na mesma palavra, que fica na cache o tempo todo. Quantas escritas na memória cada política faz?
- [ ] 1000 nas duas
- [x] 1000 no write-through e no máximo 1 no write-back
- [ ] 1 nas duas
---
O write-through manda cada escrita para a memória. O write-back só escreve o bloco sujo quando ele sai da cache (e
pode nem sair até o fim do programa).
:::

:::nota Custos da associatividade
Mais vias diminuem as falhas de conflito, mas cada acesso compara mais tags e escolhe entre mais vias: o acerto fica
um pouco mais lento e o circuito, maior. Por isso as L1 costumam ter de 4 a 8 vias, não centenas.
:::
