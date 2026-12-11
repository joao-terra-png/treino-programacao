O processador faz uma conta por nanossegundo ou menos, mas ler a memória principal (DRAM) leva dezenas de
nanossegundos. Se cada `lw` esperasse a DRAM, o pipeline passaria quase todo o tempo parado. A solução é uma
**hierarquia de memória**: memórias pequenas e rápidas perto do processador, grandes e lentas mais longe.

| nível | tamanho típico | tempo típico |
|---|---|---|
| registradores | 32 × 4 bytes | < 1 ciclo |
| cache L1 | 32–64 KB | 1–4 ciclos |
| cache L2/L3 | 256 KB – 32 MB | 10–40 ciclos |
| memória principal (DRAM) | GBs | ~100 ciclos |
| SSD / disco | TBs | milhões de ciclos |

## Por que funciona: localidade

Os programas não acessam a memória ao acaso:

- **localidade temporal**: o que foi usado agora tende a ser usado de novo logo (a variável do laço, o topo da
  pilha);
- **localidade espacial**: o que fica perto do que foi usado tende a ser usado logo (o próximo elemento do vetor).

Por isso a cache guarda **blocos** (por exemplo, 16 bytes = 4 palavras), não palavras soltas: ao trazer `v[0]`,
já vêm `v[1]`, `v[2]` e `v[3]`.

## Acerto, falha e o endereço dividido

Quando o dado está na cache, é um **acerto** (*hit*); quando não está, uma **falha** (*miss*): o bloco inteiro é
trazido da memória e o processador espera.

Na cache de **mapeamento direto**, cada bloco da memória só pode ficar numa linha. O endereço é dividido em três
partes:

| tag | índice | deslocamento |
|---|---|---|
| quem é o bloco | em que linha ele fica | qual byte dentro do bloco |

- **deslocamento**: log₂(tamanho do bloco) bits. Blocos de 16 bytes → 4 bits.
- **índice**: log₂(número de linhas) bits. 64 bytes ÷ 16 = 4 linhas → 2 bits.
- **tag**: o resto (32 − 2 − 4 = 26 bits). A linha guarda a tag do bloco que está nela e um bit de **válido**.

Um acesso é acerto quando a linha do índice está válida e guarda a mesma tag.

:::cache tamanho=64 bloco=16 vias=1
Uma cache de 64 bytes com blocos de 16 (4 linhas). Clique em **Próximo acesso** e veja o endereço colorido (tag,
índice, deslocamento), a linha escolhida e o resultado. Note que `0x40` cai na mesma linha de `0x00` e o expulsa.
```enderecos
0x00 0x04 0x10 0x00 0x40 0x00
```
:::

:::quiz
Uma cache de mapeamento direto tem 128 bytes e blocos de 8 bytes. Quantos bits de índice ela usa?
- [ ] 3
- [x] 4
- [ ] 7
---
128 ÷ 8 = 16 linhas, e 16 = 2⁴: 4 bits de índice (e 3 de deslocamento).
:::

## Os três tipos de falha (os 3 Cs)

- **Compulsória**: a primeira vez que o bloco é usado. Não há como evitar (a não ser com blocos maiores).
- **Capacidade**: a cache é pequena demais para tudo que o programa está usando.
- **Conflito**: havia espaço, mas dois blocos disputam a mesma linha. Some com mais **associatividade** (próximo
  tópico).

O simulador classifica cada falha: ele compara com uma cache **totalmente associativa** do mesmo tamanho. Se lá
também falharia, é capacidade; se lá acertaria, é conflito.

## Cache de um programa de verdade

:::cache tamanho=64 bloco=16 vias=1
Os loads de um laço que soma 8 palavras. Cada bloco traz 4 palavras: 1 falha e 3 acertos por bloco, 75% de
acertos sem fazer nada de especial. Edite o programa: percorra o vetor de 2 em 2 palavras (`addi t0, t0, 8`) e
veja a taxa cair.
```riscv
.text
    la   t0, v
    li   t1, 8
    li   a0, 0
laco:
    lw   t2, 0(t0)
    add  a0, a0, t2
    addi t0, t0, 4
    addi t1, t1, -1
    bnez t1, laco
.data
v: .word 1, 2, 3, 4, 5, 6, 7, 8
```
:::

## Tempo médio de acesso

O que importa no fim é quanto um acesso demora em média, o **AMAT** (*average memory access time*):

**AMAT = tempo de acerto + taxa de falhas × penalidade de falha**

Com acerto em 1 ciclo, 5% de falhas e 100 ciclos de penalidade: 1 + 0,05 × 100 = **6 ciclos**. Cair de 5% para
2% de falhas leva o AMAT a 3 ciclos: a taxa de falhas pesa muito.

:::nota Instruções também passam por cache
O simulador olha só os **dados** (loads e stores). Os processadores de verdade têm uma cache separada para as
instruções (L1i), com taxa de acerto altíssima: o código de um laço cabe inteiro nela.
:::
