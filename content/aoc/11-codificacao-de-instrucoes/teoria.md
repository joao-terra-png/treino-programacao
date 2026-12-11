Para o processador, uma instrução é só uma **palavra de 32 bits** na memória. O montador traduz
`add a0, a1, a2` em `0x00C58533`; o processador lê a palavra e, pelos bits, sabe o que fazer. Entender esse
formato explica vários limites do Assembly (por que o imediato do `addi` vai só até 2047, por exemplo).

## Os seis formatos

Os 7 bits de baixo são sempre o **opcode** (o tipo de instrução). O resto depende do formato:

```
        31        25 24   20 19   15 14  12 11        7 6      0
R:      [ funct7    | rs2   | rs1   |funct3| rd        | opcode ]   add, sub, and, sll, mul…
I:      [ imm[11:0]         | rs1   |funct3| rd        | opcode ]   addi, lw, jalr, ecall
S:      [ imm[11:5] | rs2   | rs1   |funct3| imm[4:0]  | opcode ]   sw, sb
B:      [imm[12|10:5]| rs2  | rs1   |funct3|imm[4:1|11]| opcode ]   beq, bne, blt…
U:      [ imm[31:12]                       | rd        | opcode ]   lui, auipc
J:      [ imm[20|10:1|11|19:12]            | rd        | opcode ]   jal
```

- `rd`, `rs1` e `rs2` têm 5 bits: 32 registradores.
- `funct3` e `funct7` escolhem a operação dentro do opcode (`add` e `sub` só diferem no `funct7`).
- Os registradores ficam **sempre nas mesmas posições** em todos os formatos: o hardware lê os registradores
  enquanto ainda decodifica a instrução. Por isso o imediato do S e do B aparece "picado".
- O bit 31 é **sempre** o sinal do imediato.

:::decodificador add a0, a1, a2
Digite outras instruções (`addi t0, t0, -1`, `sw a0, 8(sp)`, `beq a0, zero, 16`, `lui a0, 0x12345`) e veja os
campos coloridos. Clique nos bits: trocar um bit do `rd` muda o registrador de destino; trocar o `funct7` de
um `add` vira `sub`.
:::

## Imediatos

O imediato do tipo I tem 12 bits com sinal: de **−2048 a 2047**. Por isso `addi t0, t0, 5000` não existe, e o
`li t0, 5000` vira **duas** instruções: `lui` (os 20 bits de cima) e `addi` (os 12 de baixo).

:::riscv
Monte e olhe a aba **Execução**: a coluna "Código" tem as palavras; o `li` grande virou duas instruções.
```riscv
.text
main:
    li   t0, 5
    li   t1, 5000
    li   t2, -1
    addi t3, t0, -1
    sw   t0, -8(sp)
```
:::

Nos desvios (tipo B) e no `jal` (tipo J), o imediato é a **distância em bytes** até o destino, sempre par (as
instruções têm 4 bytes, e o bit 0 nem é guardado). Um `beq` alcança ±4 KiB; um `jal`, ±1 MiB.

:::quiz
Qual é o maior valor de `k` em `addi t0, t0, k`?
- [ ] 4095
- [x] 2047
- [ ] 65535
- [ ] 2³¹ − 1
---
O imediato do tipo I tem 12 bits em complemento de dois: de −2¹¹ = −2048 a 2¹¹ − 1 = 2047.
:::

## Decodificando com deslocamentos e máscaras

Para tirar um campo da palavra `w`, desloca-se para a direita até o campo chegar ao bit 0 e zera-se o resto com
um E:

```
rd     = (w >> 7)  & 0x1F      # 5 bits
funct3 = (w >> 12) & 0x7       # 3 bits
rs1    = (w >> 15) & 0x1F
```

Em RISC-V: `srli t1, t0, 7` e depois `andi t1, t1, 31`. Para um imediato com sinal, use o deslocamento
**aritmético**: `srai t1, t0, 20` já dá o imediato do tipo I estendido. É exatamente o que o decodificador do
processador faz, com fios em vez de instruções.

:::nota Load antes da hora
Nos exercícios, a palavra a decodificar está no `.data`. O código inicial já traz as duas linhas que a carregam
num registrador (`la` e `lw`); o `lw` é explicado no tópico 13.
:::
