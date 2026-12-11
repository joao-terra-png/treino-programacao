As instruções de conta pegam dois registradores (ou um registrador e um imediato) e põem o resultado num
terceiro. Não há "conta com a memória": tudo passa pelos registradores.

## Aritmética

| instrução | faz |
|---|---|
| `add rd, rs1, rs2` / `addi rd, rs1, imm` | soma |
| `sub rd, rs1, rs2` | subtração (não existe `subi`: use `addi` com o negativo) |
| `mul rd, rs1, rs2` | multiplicação (os 32 bits de baixo do produto) |
| `mulh rd, rs1, rs2` | os 32 bits de **cima** do produto de 64 bits |
| `div rd, rs1, rs2` / `divu` | divisão com / sem sinal (trunca para zero, como C) |
| `rem rd, rs1, rs2` / `remu` | resto com / sem sinal (o sinal é o do dividendo) |
| `neg rd, rs` | `rd = −rs` (pseudo: `sub rd, zero, rs`) |

`mul`, `div` e `rem` são da extensão **M**. Dividir por zero **não** trava o RISC-V: `div` dá −1 e `rem` dá o
próprio dividendo. Overflow também não avisa nada: o resultado dá a volta (complemento de dois, tópico 2).

:::riscv
Calcula `(a + b) × c − d / e` e o resto. Execute passo a passo e acompanhe os temporários.
```riscv
.text
main:
    li   t0, 7          # a
    li   t1, 5          # b
    li   t2, 3          # c
    li   t3, -17        # d
    li   t4, 5          # e
    add  t5, t0, t1     # a + b = 12
    mul  t5, t5, t2     # × c = 36
    div  t6, t3, t4     # d / e = -3 (trunca para zero)
    rem  a1, t3, t4     # resto = -2 (sinal do dividendo)
    sub  a0, t5, t6     # 36 - (-3) = 39
```
:::

## Lógica bit a bit

| instrução | faz | uso típico |
|---|---|---|
| `and` / `andi` | E bit a bit | **zerar** bits: `andi t0, t0, 0xFF` fica com o byte de baixo |
| `or` / `ori` | OU | **ligar** bits: `ori t0, t0, 0x20` liga o bit 5 |
| `xor` / `xori` | OU exclusivo | **inverter** bits: `xori t0, t0, 1` inverte o bit 0 |
| `not rd, rs` | inverte todos (pseudo: `xori rd, rs, -1`) | |

O número usado para escolher os bits é a **máscara**.

## Deslocamentos

| instrução | faz |
|---|---|
| `sll` / `slli` | desloca à esquerda (× 2ᵏ) |
| `srl` / `srli` | à direita, entram zeros (÷ 2ᵏ sem sinal) |
| `sra` / `srai` | à direita, repete o sinal (÷ 2ᵏ com sinal, arredondando para baixo) |

Multiplicar por constantes com deslocamentos é um truque clássico (e mais rápido em processadores sem `mul`):
`10x = 8x + 2x = (x << 3) + (x << 1)`.

:::preveja
Quanto vale `a0` no fim? (Responda em decimal.)
```riscv
.text
main:
    li   t0, -20
    srai t1, t0, 2
    srli t2, t0, 28
    add  a0, t1, t2
    li   a7, 1
    ecall
```
```saida
10
```
:::

`−20 >> 2` (aritmético) = −5. `−20` é `0xFFFFFFEC`; `>> 28` lógico deixa `0xF` = 15. −5 + 15 = 10.

## Comparações sem desvio

`slt rd, rs1, rs2` põe **1** em `rd` se `rs1 < rs2` (com sinal), senão 0; `sltu` compara sem sinal; `slti`
compara com um imediato. `seqz rd, rs` (pseudo) dá 1 se `rs == 0`. Servem para calcular condições como números.

## Constantes grandes

`li` aceita qualquer número de 32 bits: se não couber em 12 bits, o montador usa `lui` (carrega os 20 bits de
cima) + `addi`. Cuidado com o sinal do `addi`: para `0x12345FFF`, o `lui` carrega `0x12346` e o `addi` soma
`−1`. O `li` resolve isso para você.

:::quiz
Qual instrução deixa em `t1` só os 4 bits de baixo de `t0`?
- [ ] `ori t1, t0, 15`
- [x] `andi t1, t0, 15`
- [ ] `srli t1, t0, 4`
- [ ] `xori t1, t0, 15`
---
`15 = 0b1111`: o E com a máscara mantém os 4 bits de baixo e zera todos os outros.
:::
