**RISC-V** é um conjunto de instruções (ISA) aberto, simples e moderno, usado na disciplina e no processador dos
labs. Aqui você programa direto na linguagem da máquina — o **Assembly** — e vê cada instrução mexer nos
registradores e na memória. Usamos o **RV32I** (inteiros de 32 bits) com a extensão **M** (multiplicação e
divisão).

## Registradores

O processador tem 32 registradores de 32 bits, `x0` a `x31`. Cada um tem um **nome da ABI** que diz para que ele
costuma ser usado:

| nome | registrador | uso |
|---|---|---|
| `zero` | x0 | sempre vale 0 (escrever nele não faz nada) |
| `ra` | x1 | endereço de retorno das funções |
| `sp` | x2 | ponteiro da pilha |
| `t0`–`t6` | x5–7, x28–31 | temporários |
| `s0`–`s11` | x8–9, x18–27 | "salvos": preservados entre chamadas |
| `a0`–`a7` | x10–17 | argumentos e retorno das funções (e das ecalls) |

Fora deles há o **pc** (*program counter*), o endereço da próxima instrução. Em Assembly não existem variáveis:
os valores ficam em registradores (rápidos, poucos) ou na memória (muita, mais lenta).

## Primeiras instruções

```
li   t0, 7          # t0 = 7          (load immediate)
addi t1, t0, 5      # t1 = t0 + 5     (soma com um imediato)
add  a0, t0, t1     # a0 = t0 + t1
sub  a1, t1, t0     # a1 = t1 - t0
mv   a2, a0         # a2 = a0         (copia)
```

O destino vem **primeiro**. Uma instrução por linha; `#` começa um comentário. Um nome seguido de `:` é um
**rótulo**: dá nome ao endereço daquela linha.

:::riscv
Clique em **Passo** várias vezes e veja, à direita, o registrador que mudou acender. Depois troque a base para
hexa ou binário. **Voltar** desfaz a última instrução.
```riscv
.text
main:
    li   t0, 7
    addi t1, t0, 5
    add  a0, t0, t1
    sub  a1, t1, t0
    mv   a2, a0
    addi a3, zero, -1
```
:::

## Conversando com o mundo: ecall

A instrução `ecall` pede um serviço ao "sistema": o número do serviço vai em **a7** e o argumento em **a0**.

| a7 | serviço |
|---|---|
| 1 | imprime o inteiro de a0 |
| 4 | imprime o texto que começa no endereço a0 (até o `\0`) |
| 5 | lê um inteiro da entrada para a0 |
| 11 | imprime o caractere de a0 |
| 10 | termina o programa |

:::riscv
Lê dois números (escreva-os na caixa "Entrada", um por linha) e imprime a soma. `la` carrega o **endereço** de
um rótulo do `.data`.
```riscv
.text
main:
    li   a7, 5          # lê o primeiro número
    ecall
    mv   t0, a0
    li   a7, 5          # lê o segundo
    ecall
    add  t0, t0, a0
    la   a0, texto      # imprime "Soma: "
    li   a7, 4
    ecall
    mv   a0, t0         # imprime a soma
    li   a7, 1
    ecall
    li   a7, 10         # fim
    ecall

.data
texto: .string "Soma: "
```
```entrada
20
22
```
:::

O programa também termina se chegar ao fim do código, ou num `j` para ele mesmo (`fim: j fim`), o jeito dos labs
(lá não há sistema operacional para receber o `ecall 10`).

## O mapa da memória

O simulador usa o mesmo mapa dos labs da DE0-CV:

| endereço | o que tem |
|---|---|
| `0x000`–`0x1FF` | `.text`: o código (até 128 instruções) |
| `0x100`–`0x1FF` | para `lw`/`sw`: entrada e saída — LEDs, displays, chaves e botões (tópico 19) |
| `0x200`… | `.data`: os dados do programa |
| … `0xFFFF` | a pilha, que começa no topo (`sp = 0x10000`) e cresce para baixo |

Como no processador dos labs, as instruções são buscadas numa memória e os `lw`/`sw` de `0x100` a `0x1FF` vão
para a placa: por isso as duas faixas se sobrepõem sem conflito.

:::quiz
Depois de `li t0, 5` e `add zero, t0, t0`, quanto vale `zero`?
- [x] 0
- [ ] 10
- [ ] 5
---
`x0` é ligado ao terra: escrever nele não tem efeito. Isso é útil: `add zero, ...` descarta um resultado e
`addi zero, zero, 0` é o `nop` (não faz nada).
:::

:::nota Como os exercícios são corrigidos
Nos exercícios de RISC-V, a correção roda o seu programa e a solução e compara o **estado final** pedido no
enunciado (registradores, variáveis do `.data`, a saída das ecalls ou a placa). No envio, roda também com outros
valores (outra entrada ou outros dados no `.data`), para conferir que o programa não depende de um caso só.
:::
