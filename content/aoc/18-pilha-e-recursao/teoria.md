A **pilha** é uma região da memória usada pelas funções para guardar o que não cabe (ou não pode ficar) nos
registradores: o `ra`, os registradores `s`, variáveis locais e vetores locais. O registrador `sp` aponta para o
**topo** da pilha.

## Empilhar e desempilhar

No RISC-V a pilha **cresce para baixo**: começa em `0x10000` e, para reservar espaço, **subtraímos** de `sp`.

```
addi sp, sp, -8      # reserva 8 bytes
sw   t0, 4(sp)       # "push" t0
sw   t1, 0(sp)       # "push" t1
…
lw   t1, 0(sp)       # "pop" na ordem inversa
lw   t0, 4(sp)
addi sp, sp, 8       # devolve o espaço
```

Pela convenção, `sp` fica sempre **múltiplo de 16** (por isso costumamos reservar 16 bytes mesmo usando menos).

## O quadro de pilha

Cada chamada em andamento tem o seu pedaço da pilha, o **quadro** (*stack frame*): o `ra` de quem chamou, os
`s` que ela vai usar e as variáveis locais. Quando a função volta, o quadro é liberado. Como cada chamada tem o
seu quadro, a mesma função pode estar em andamento várias vezes ao mesmo tempo: é isso que permite a
**recursão**.

:::riscv
Fatorial recursivo: `fat(n) = n * fat(n - 1)`, com `fat(0) = 1`. Mude para a região **pilha** na aba Memória e
execute passo a passo: cada chamada empilha `ra` e `n`, e a pilha volta ao topo no fim.
```riscv
.text
main:
    li   a0, 5
    call fat
    li   a7, 1
    ecall               # 120
    li   a7, 10
    ecall

fat:
    bnez a0, recursao
    li   a0, 1          # caso base: fat(0) = 1
    ret
recursao:
    addi sp, sp, -16
    sw   ra, 12(sp)     # guarda o ra
    sw   a0, 8(sp)      # guarda n (a0 vai mudar)
    addi a0, a0, -1
    call fat            # a0 = fat(n - 1)
    lw   t0, 8(sp)      # recupera n
    mul  a0, t0, a0     # n * fat(n - 1)
    lw   ra, 12(sp)
    addi sp, sp, 16
    ret
```
:::

## Como pensar uma função recursiva em Assembly

1. Escreva primeiro em C (caso base e chamada recursiva).
2. Caso base: calcula e `ret` (não precisa de quadro se não chamar ninguém).
3. Caso recursivo: reserva o quadro, guarda `ra` e tudo que vai ser usado **depois** da chamada (o `n`, um
   resultado parcial), chama, recupera, calcula, restaura `ra` e devolve o espaço.

:::quiz
Com `sp = 0x10000`, `main` chama `fat(3)` e cada chamada recursiva reserva 16 bytes. Qual é o menor valor de `sp`
durante a execução?
- [ ] `0xFFF0`
- [x] `0xFFD0`
- [ ] `0xFFC0`
---
`fat(3)`, `fat(2)` e `fat(1)` reservam quadros; `fat(0)` é o caso base e não reserva. 3 × 16 = 48 = `0x30`:
`0x10000 − 0x30 = 0xFFD0`.
:::

:::erro-comum Recursão sem caso base
Cada chamada desce 16 bytes. Sem um caso base, a pilha desce até invadir o `.data` (ou sair da memória, no
simulador). E esquecer de restaurar o `ra` faz o `ret` voltar para o lugar errado: o simulador avisa que o PC
saiu do código.
:::
