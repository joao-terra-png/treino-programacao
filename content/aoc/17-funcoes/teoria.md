Uma função em Assembly é um trecho de código com um rótulo, que alguém **chama** e que depois **volta** para
onde foi chamado. Duas instruções fazem isso:

- `jal ra, funcao` (ou só `call funcao`): guarda em `ra` o endereço da instrução seguinte e salta;
- `jalr zero, 0(ra)` (ou só `ret`): salta de volta para o endereço que está em `ra`.

## A convenção de chamada

Para funções escritas por pessoas diferentes funcionarem juntas, todo mundo segue as mesmas regras (a **ABI**):

| registradores | papel | quem preserva |
|---|---|---|
| `a0`–`a7` | argumentos; `a0` (e `a1`) devolvem o resultado | ninguém: a função pode mudar |
| `t0`–`t6` | temporários | ninguém: depois de um `call`, considere perdidos |
| `s0`–`s11` | salvos | a função **chamada**: se usar, guarda e restaura |
| `ra` | endereço de retorno | quem chama outra função precisa guardá-lo |
| `sp` | ponteiro da pilha | volta ao valor do começo |

:::riscv
`main` chama `quadrado` duas vezes. Execute passo a passo e veja o `ra` mudar no `call` e o `pc` voltar no
`ret`.
```riscv
.text
main:
    li   a0, 7
    call quadrado        # a0 = 49
    mv   s0, a0
    li   a0, -3
    call quadrado        # a0 = 9
    add  a0, s0, a0
    li   a7, 1
    ecall                # 58
    li   a7, 10
    ecall

# int quadrado(int x) { return x * x; }
quadrado:
    mul  a0, a0, a0
    ret
```
:::

Repare no `li a7, 10` + `ecall` no fim de `main`: sem ele, o processador continuaria e executaria `quadrado` mais
uma vez, "caindo" dentro da função.

## Funções que chamam funções

O `call` sobrescreve o `ra`. Se uma função `f` chama `g`, o `ra` de quem chamou `f` se perde, e o `ret` de `f`
voltaria para dentro dela mesma. A solução é guardar `ra` na **pilha** antes e restaurar depois (o próximo
tópico explica a pilha com calma):

```
f:
    addi sp, sp, -16      # reserva espaço na pilha
    sw   ra, 12(sp)       # guarda o ra
    …
    call g
    …
    lw   ra, 12(sp)       # restaura
    addi sp, sp, 16
    ret
```

O mesmo vale para `s0`–`s11`: a função que usar um deles guarda o valor antigo na pilha e devolve no fim.

:::quiz
Depois de `call g`, quais registradores podem ter mudado?
- [ ] Só `a0`
- [x] `a0`–`a7`, `t0`–`t6` e `ra`
- [ ] Todos
- [ ] Nenhum
---
Pela convenção, `g` pode mudar argumentos e temporários (e o `call` muda `ra`). Os `s` e o `sp` voltam como
estavam. Por isso valores que precisam sobreviver a uma chamada vão para registradores `s`.
:::
