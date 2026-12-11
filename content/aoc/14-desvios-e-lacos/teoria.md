Até aqui os programas iam em linha reta. Para `if`, `while` e `for`, o processador precisa **pular**: as
instruções de **desvio** comparam dois registradores e, se a condição for verdadeira, mudam o `pc` para um
rótulo.

## As instruções de desvio

| instrução | desvia se |
|---|---|
| `beq rs1, rs2, rótulo` | `rs1 == rs2` |
| `bne rs1, rs2, rótulo` | `rs1 != rs2` |
| `blt rs1, rs2, rótulo` / `bltu` | `rs1 < rs2` (com / sem sinal) |
| `bge rs1, rs2, rótulo` / `bgeu` | `rs1 >= rs2` |
| `j rótulo` | sempre (salto incondicional) |

E as pseudo-instruções `beqz`, `bnez`, `bgt`, `ble`, `bltz`, `bgez`… (o montador troca os operandos ou usa
`zero`).

## if e if-else

O jeito mais comum é **desviar quando a condição é falsa**, pulando o bloco do `if`:

```
# if (a < b) c = a; else c = b;
    bge  a0, a1, senao    # condição falsa (a >= b): pula
    mv   a2, a0           # bloco do if
    j    fimse            # pula o else
senao:
    mv   a2, a1           # bloco do else
fimse:
```

## Laços

Um `while` é um `if` com um salto de volta para o começo:

:::riscv
Soma de 1 a n (`n` no `.data`). Coloque um **breakpoint** (o círculo à esquerda da linha, na aba Execução) no
`add` e use **Executar** para parar a cada volta.
```riscv
.text
main:
    la   t0, n
    lw   t0, 0(t0)      # t0 = n
    li   t1, 1          # i = 1
    li   a0, 0          # soma = 0
laco:
    bgt  t1, t0, fim    # while (i <= n)
    add  a0, a0, t1     #   soma += i
    addi t1, t1, 1      #   i++
    j    laco
fim:
    li   a7, 1
    ecall

.data
n: .word 10
```
:::

Um `for (i = 0; i < n; i++)` tem a mesma forma: inicialização antes do rótulo, teste no começo, incremento no
fim do corpo, `j` de volta.

:::nota Testar no fim economiza um salto
Compiladores costumam testar a condição **no fim** (um `do-while`), com um teste extra antes de entrar:
`blt t1, t0, laco` no fim substitui o `j` e o teste do começo. Uma instrução a menos por volta.
:::

## Com sinal ou sem sinal?

`blt` e `bge` tratam os registradores como números com sinal; `bltu` e `bgeu`, como sem sinal. Com
`t0 = −1` (`0xFFFFFFFF`) e `t1 = 1`: `blt t0, t1` desvia (−1 < 1), mas `bltu t0, t1` **não** (4294967295 > 1).
Um truque: `bltu i, n, …` testa `0 ≤ i < n` de uma vez só.

:::quiz
Para traduzir `if (x == 0) { … }`, qual desvio pula o bloco?
- [ ] `beqz x, fim`
- [x] `bnez x, fim`
- [ ] `blt x, zero, fim`
---
Desviamos quando a condição é **falsa**: se `x != 0`, pula o bloco. Se `x == 0`, segue em frente e executa o
bloco.
:::

:::erro-comum Laço infinito
Esquecer o incremento ou o `j` errado faz o programa nunca acabar. O simulador para depois de 2 milhões de
instruções e mostra a linha onde estava: use **Passo** a partir daí para ver o que não muda.
:::
