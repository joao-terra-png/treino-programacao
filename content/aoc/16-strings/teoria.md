Em C (e em Assembly), uma string é só um **vetor de bytes** com os códigos dos caracteres, terminado por um byte
**zero** (`'\0'`). Não há tamanho guardado em lugar nenhum: para saber onde a string acaba, é preciso andar até
achar o zero.

```
.data
msg: .string "AOC"     # bytes 0x41 0x4F 0x43 0x00 a partir de 0x200
```

`.string` (ou `.asciz`) já põe o `\0` no fim; `.ascii` não põe.

## Percorrendo até o zero

O padrão de quase todo laço de string: carregar um byte com `lbu`, parar se for zero, fazer algo, avançar o
ponteiro **1** byte.

:::riscv
Calcula o tamanho de `msg` (como o `strlen` de C) e imprime. Olhe a coluna de texto da aba Memória.
```riscv
.text
main:
    la   t0, msg
    li   a0, 0
laco:
    lbu  t1, 0(t0)
    beqz t1, fim        # achou o \0
    addi a0, a0, 1
    addi t0, t0, 1      # próximo byte
    j    laco
fim:
    li   a7, 1
    ecall

.data
msg: .string "Arquitetura"
```
:::

## Comparando e trocando caracteres

Caracteres são números: `'a'` é 97 e o montador aceita o número direto. Para testar se `t1` é minúscula:
`li t2, 97` e `li t3, 122`, depois `blt t1, t2, …` e `bgt t1, t3, …`. Para virar maiúscula, subtraia 32 (ou
desligue o bit 5 com `andi t1, t1, -33`) e escreva de volta com `sb`.

:::quiz
Quantos bytes ocupa `.string "RISC-V"`?
- [ ] 6
- [x] 7
- [ ] 8
---
Seis caracteres e o `\0` do fim.
:::

:::erro-comum Usar lw numa string
`lw` lê **4** caracteres de uma vez (em little-endian, o primeiro fica no byte de baixo) e precisa de endereço
alinhado. Para andar caractere por caractere, use `lbu` e `sb`.
:::

:::nota Acentos ocupam mais de um byte
Em UTF-8 `"ç"` tem 2 bytes (tópico 4). Os exercícios usam só caracteres ASCII para cada byte ser uma letra.
:::
