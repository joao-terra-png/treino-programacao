No monociclo, o clock é tão lento quanto o `lw`. Há duas ideias para fazer melhor, e as duas começam dividindo a
instrução em **etapas** curtas, cada uma de um ciclo.

## Multiciclo (conceito)

As etapas do RISC-V são cinco:

| etapa | sigla | o que faz |
|---|---|---|
| busca | IF | lê a instrução no PC e calcula PC + 4 |
| decodificação | ID | lê os registradores e monta o imediato |
| execução | EX | a ULA calcula (ou compara, no desvio) |
| memória | MEM | load ou store acessam a memória de dados |
| escrita | WB | o resultado volta para o banco de registradores |

No **multiciclo**, cada instrução usa só as etapas de que precisa, uma por ciclo, e o mesmo hardware (uma ULA,
uma memória) é reaproveitado em etapas diferentes. No processador do lab 10 (o `riscvmulti` do Harris & Harris):

| instrução | ciclos |
|---|---|
| `lw` | 5 |
| `sw`, tipo R, tipo I, `jal` | 4 |
| desvios (`beq`…) | 3 |

O clock fica curto (o tempo da etapa mais lenta, por exemplo 200 ps em vez de 800 ps), mas cada instrução leva
vários ciclos: o CPI (ciclos por instrução) fica entre 3 e 5.

## Pipeline: uma linha de montagem

Numa lavanderia com lavadora, secadora e passadeira, ninguém espera a primeira roupa ficar pronta para colocar a
segunda na lavadora. O **pipeline** faz o mesmo: enquanto uma instrução está no EX, a seguinte está no ID e a
outra já está sendo buscada (IF). Cada etapa ganha seus registradores de pipeline (IF/ID, ID/EX, EX/MEM, MEM/WB)
para guardar o que a instrução leva para a próxima etapa.

:::pipeline
Cinco instruções sem dependência entre elas. Cada linha é uma instrução, cada coluna um ciclo: a primeira termina
no ciclo 5 e, a partir daí, **uma termina por ciclo**. Clique num número de ciclo para ver o que cada estágio faz.
```riscv
.text
    li   t0, 1
    li   t1, 2
    li   t2, 3
    li   t3, 4
    li   t4, 5
```
:::

Com **n** instruções e nenhuma parada, o pipeline de 5 estágios leva **n + 4** ciclos: 4 para encher e depois uma
instrução por ciclo. O CPI tende a 1 quando n cresce (5 instruções: 9 ciclos, CPI 1,8; 1000 instruções: 1004
ciclos, CPI ≈ 1).

:::quiz
Um programa de 100 instruções sem nenhuma dependência leva quantos ciclos no pipeline de 5 estágios?
- [ ] 100
- [x] 104
- [ ] 500
---
4 ciclos para encher o pipeline (a primeira instrução sai no ciclo 5) e depois uma por ciclo: 100 + 4 = 104.
:::

## Latência × vazão

O pipeline **não deixa uma instrução mais rápida**: cada uma continua passando pelas 5 etapas (a latência até
aumenta um pouco, por causa dos registradores entre as etapas). O que melhora é a **vazão**: quantas instruções
terminam por segundo. Em monociclo a 800 ps, uma instrução a cada 800 ps; com pipeline a 200 ps, uma a cada
200 ps, quatro vezes mais.

:::desempenho comparar
O mesmo programa nos três processadores. Mude os períodos do clock e veja qual ganha; aumente o laço (o `li t1`)
para ver o pipeline se afastar.
```riscv
.text
    li   t1, 20
    li   a0, 0
laco:
    add  a0, a0, t1
    addi t1, t1, -1
    bnez t1, laco
```
:::

:::nota Por que o pipeline não chega a 5× mais rápido
O ganho ideal seria o número de estágios, mas as etapas não têm o mesmo tamanho (o clock é o da mais lenta), os
registradores de pipeline custam um pouco de tempo e, principalmente, há os **conflitos** (*hazards*): uma
instrução que precisa do resultado de outra que ainda não terminou, ou um desvio que ainda não se sabe para onde
vai. Eles são o próximo tópico.
:::
