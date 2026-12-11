Como o processador acende um LED? Nos labs da disciplina (e na maioria dos sistemas embarcados), os dispositivos
aparecem como se fossem **endereços de memória**: escrever num certo endereço acende LEDs; ler de outro devolve
as chaves. É a **E/S mapeada em memória**: não há instrução especial, só `lw` e `sw`.

## Os endereços da placa

O simulador usa os mesmos endereços do processador dos labs na DE0-CV:

| endereço | dispositivo | acesso |
|---|---|---|
| `0x104` | LEDR9–LEDR0 (10 LEDs) | `sw`: os 10 bits de baixo acendem os LEDs |
| `0x108` | HEX5–HEX0 (6 displays) | `sw`: cada grupo de 4 bits aparece como um dígito hexa |
| `0x110` | KEY3–KEY0 (4 botões) | `lw`: **0 = apertado** (ativos em zero, como na placa) |
| `0x120` | SW9–SW0 (10 chaves) | `lw`: 1 = chave para cima |

:::riscv
Lê as chaves e copia para os LEDs, para sempre. Execute, abra **Placa** à direita e mexa nas chaves: o programa
fica no laço (o simulador pausa depois de 2 milhões de instruções; aperte Executar de novo).
```riscv
.text
main:
    li   t0, 0x120      # endereço das chaves
    li   t1, 0x104      # endereço dos LEDs
laco:
    lw   t2, 0(t0)
    sw   t2, 0(t1)
    j    laco
```
:::

## Displays de 7 segmentos

Na placa de verdade, cada display tem 7 segmentos ligados **em 0** (ativos em zero), e quem converte o número em
segmentos é o hardware do lab (o `dec7seg` em SystemVerilog). Aqui, como no processador dos labs, basta escrever
o número em `0x108`: o display `HEXk` mostra os bits `4k+3 … 4k`.

:::riscv
Conta de 0 a 15 nos displays, um número por vez (use **Passo** ou breakpoints no `sw` para ver mudando).
```riscv
.text
main:
    li   t0, 0x108
    li   t1, 0
    li   t2, 16
laco:
    sw   t1, 0(t0)
    addi t1, t1, 1
    blt  t1, t2, laco
fim:
    j    fim
```
:::

## Lendo botões

Os botões são **ativos em zero**: solto = 1, apertado = 0. Para saber se KEY0 está apertado: `lw t2, 0(t0)` de
`0x110`, `andi t2, t2, 1` e `beqz t2, apertado`. Para ter "1 = apertado", inverta os bits: `xori t2, t2, 0xF`.

:::quiz
`lw` de `0x110` deu `0b1010`. Quais botões estão apertados?
- [ ] KEY3 e KEY1
- [x] KEY2 e KEY0
- [ ] Nenhum
---
Os bits em 0 são os apertados: bit 2 e bit 0.
:::

:::nota Os mesmos programas na placa
No próximo bloco da AOC (Verilog, Fase 13), você vê o outro lado: o hardware que decodifica esses endereços e liga
os fios dos LEDs, e roda o seu programa no processador dos labs dentro do simulador da DE0-CV.
:::
