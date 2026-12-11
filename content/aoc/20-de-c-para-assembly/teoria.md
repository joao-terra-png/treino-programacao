Um compilador de C faz, de forma sistemática, o que você fez nos últimos tópicos: escolhe registradores para as
variáveis, transforma `if` e laços em desvios e funções em `call`/`ret`. Traduzir à mão algumas vezes ajuda a ler
o Assembly que o compilador gera (e a entender por que um código é mais rápido que outro).

## Variáveis

Variáveis **globais** ficam no `.data` (com rótulo); **locais** ficam em registradores `t` (se não precisam
sobreviver a chamadas), `s` (se precisam) ou na pilha. Ponteiros são só endereços em registradores.

:::comparacao if-else
```c
if (x < 0)
    y = -x;
else
    y = 2 * x;
```

```
    # x em t0, y em t1
    bgez t0, senao      # condição falsa: pula
    neg  t1, t0
    j    fimse
senao:
    slli t1, t0, 1
fimse:
```
:::

:::comparacao for com vetor
```c
int soma = 0;
for (int i = 0; i < n; i++)
    soma += v[i];
```

```
    # v em a0, n em a1, soma em t0, i em t1
    li   t0, 0
    li   t1, 0
for:
    bge  t1, a1, fimfor
    slli t2, t1, 2       # i * 4
    add  t2, a0, t2      # &v[i]
    lw   t3, 0(t2)
    add  t0, t0, t3
    addi t1, t1, 1
    j    for
fimfor:
```
:::

:::comparacao while com string
```c
int n = 0;
while (s[n] != '\0')
    n++;
```

```
    # s em a0, n em t0
    li   t0, 0
while:
    add  t1, a0, t0
    lbu  t2, 0(t1)
    beqz t2, fimwhile
    addi t0, t0, 1
    j    while
fimwhile:
```
:::

## Funções

Os argumentos vão em `a0`, `a1`…, o retorno em `a0`; quem chama outras funções guarda `ra`; variáveis que
precisam sobreviver a um `call` vão para registradores `s` (salvos na pilha).

:::riscv
`int potencia(int b, int e)` iterativa, chamada pelo `main`. Compare com o C no comentário.
```riscv
.text
main:
    li   a0, 3
    li   a1, 4
    call potencia       # potencia(3, 4)
    li   a7, 1
    ecall               # 81
    li   a7, 10
    ecall

# int potencia(int b, int e) {
#     int r = 1;
#     while (e > 0) { r = r * b; e--; }
#     return r;
# }
potencia:
    li   t0, 1          # r
laco:
    blez a1, fim
    mul  t0, t0, a0
    addi a1, a1, -1
    j    laco
fim:
    mv   a0, t0
    ret
```
:::

:::quiz
Em `for (i = 0; i < n; i++) v[i] = 0;`, com `v` de `int`, quanto o endereço avança por volta?
- [ ] 1 byte
- [x] 4 bytes
- [ ] 8 bytes
---
Cada `int` tem 4 bytes no RV32. Num vetor de `char` seria 1; de `short`, 2.
:::

:::nota Para ir além
Compiladores reais otimizam: guardam o ponteiro em vez do índice, testam a condição no fim do laço e evitam a
pilha quando dá. Experimente o Compiler Explorer (godbolt.org) com "RISC-V rv32gc gcc" e `-O1` para comparar com
as suas traduções.
:::
