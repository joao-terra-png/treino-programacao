Um vetor é uma sequência de elementos do mesmo tamanho, um depois do outro na memória. Para chegar ao elemento
`v[i]`, basta uma conta: **endereço base + i × tamanho do elemento**.

```
.data
v: .word 3, 1, 4, 1, 5      # v[0] em 0x200, v[1] em 0x204, v[2] em 0x208…
```

## Dois jeitos de percorrer

**Com índice**: calcula o endereço a cada volta (`i × 4` é `i << 2`).

```
    slli t2, t1, 2        # t2 = i * 4
    add  t2, t0, t2       # t2 = &v[i]
    lw   t3, 0(t2)        # t3 = v[i]
```

**Com ponteiro**: um registrador aponta para o elemento atual e anda 4 bytes por volta. É mais curto e é o que
os compiladores costumam gerar.

:::riscv
Soma do vetor com ponteiro: `t0` anda pelo vetor e `t1` aponta para o fim. Acompanhe `t0` e a memória.
```riscv
.text
main:
    la   t0, v          # ponteiro para v[0]
    la   t1, n
    lw   t1, 0(t1)
    slli t1, t1, 2
    add  t1, t0, t1     # fim = v + n*4
    li   a0, 0
laco:
    bgeu t0, t1, fim
    lw   t2, 0(t0)
    add  a0, a0, t2
    addi t0, t0, 4      # próximo elemento
    j    laco
fim:
    li   a7, 1
    ecall

.data
n: .word 5
v: .word 3, 1, 4, 1, 5
```
:::

## Vetores de bytes

Um vetor de `char` (ou `.byte`) anda **1** byte por elemento: `lbu t3, 0(t0)` e `addi t0, t0, 1`. O tamanho do
elemento está em todo lugar: no deslocamento, no passo do ponteiro e no `lw`/`lbu`.

:::quiz
`v` é um vetor de `.half` (2 bytes). Qual é o endereço de `v[5]` se `v` começa em `0x200`?
- [ ] `0x205`
- [x] `0x20A`
- [ ] `0x214`
---
`0x200 + 5 × 2 = 0x200 + 10 = 0x20A`.
:::

## Reservando espaço

`.space 40` reserva 40 bytes zerados (10 palavras). Para um vetor que o programa vai preencher, use
`.space` e lembre o tamanho do elemento.

:::erro-comum Esquecer o × 4
`add t2, t0, t1` com `t1 = i` aponta para o **byte** `i`, não para a palavra `i`. O `lw` em seguida dá erro de
endereço desalinhado (ou lê metade de um número com metade de outro, em processadores que aceitam).
:::
