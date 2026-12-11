Os registradores são poucos. Os dados de verdade (variáveis globais, vetores, strings, a pilha) ficam na
**memória**, e o RISC-V só mexe nela com duas famílias de instruções: **load** (memória → registrador) e
**store** (registrador → memória). É uma arquitetura *load/store*.

## Endereços e o .data

A memória é uma sequência de bytes, cada um com um endereço. Na seção `.data` reservamos espaço e damos nomes:

```
.data
x:     .word 10          # 4 bytes em 0x200
y:     .word -3          # 4 bytes em 0x204
nome:  .string "AOC"     # 4 bytes (com o \0) em 0x208
```

`la t0, x` põe o **endereço** de `x` em `t0` (não o valor!). Depois, `lw` lê o valor que está lá.

## lw e sw

```
lw rd, desloc(rs1)     # rd = a palavra no endereço rs1 + desloc
sw rs2, desloc(rs1)    # a palavra no endereço rs1 + desloc = rs2
```

O endereço é sempre **registrador + deslocamento** (um imediato de 12 bits). Repare que no `sw` o registrador
com o valor vem **primeiro**, e o destino é a memória.

:::riscv
Calcula `z = x + y` na memória. Monte e veja na aba Memória (região `.data`) os valores e os nomes; a palavra que
mudou acende.
```riscv
.text
main:
    la   t0, x
    lw   t1, 0(t0)      # t1 = x
    lw   t2, 4(t0)      # t2 = y (está 4 bytes depois de x)
    add  t3, t1, t2
    la   t4, z
    sw   t3, 0(t4)      # z = t3

.data
x: .word 10
y: .word -3
z: .word 0
```
:::

## Bytes e meias palavras

| instrução | lê / escreve | sinal |
|---|---|---|
| `lw` / `sw` | 4 bytes (word) | — |
| `lh` / `lhu` / `sh` | 2 bytes (half) | `lh` estende o sinal, `lhu` completa com zeros |
| `lb` / `lbu` / `sb` | 1 byte | `lb` estende o sinal, `lbu` completa com zeros |

Um byte `0xF0` lido com `lb` vira `−16` (`0xFFFFFFF0`); com `lbu`, `240`. Para caracteres de texto use `lbu`.

:::preveja
O que é impresso?
```riscv
.text
main:
    la   t0, dados
    lb   a0, 0(t0)
    li   a7, 1
    ecall
    li   a0, 32
    li   a7, 11
    ecall
    lbu  a0, 0(t0)
    li   a7, 1
    ecall

.data
dados: .byte 0xF0
```
```saida
-16 240
```
:::

## Alinhamento e endianness

Um `lw` precisa de um endereço **múltiplo de 4** (e `lh`, de 2): `lw t0, 2(t1)` com `t1 = 0x200` dá erro de
**endereço desalinhado** no simulador (e no processador dos labs). As palavras ficam em **little-endian**
(tópico 4): o byte de baixo no endereço menor. Por isso, depois de `sw` de `0x12345678` em `0x200`, um `lbu` de
`0x200` lê `0x78`.

:::erro-comum Confundir endereço e valor
`la t0, x` dá o endereço (`0x200`); `lw t1, 0(t0)` dá o valor de `x`. Esquecer o `lw` e somar o endereço é o erro
mais comum. Outro: esquecer que o deslocamento conta **bytes**: o segundo `.word` está em `4(t0)`, não em `1(t0)`.
:::

:::quiz
`v` é um vetor de `.word`. Qual instrução lê `v[3]` se `t0` tem o endereço de `v`?
- [ ] `lw t1, 3(t0)`
- [x] `lw t1, 12(t0)`
- [ ] `lb t1, 3(t0)`
---
Cada `.word` ocupa 4 bytes: `v[3]` está `3 × 4 = 12` bytes depois do começo.
:::
