No pipeline, várias instruções estão no meio do caminho ao mesmo tempo. Quando uma depende de outra que ainda
não terminou, temos um **conflito** (*hazard*). Os dois que mais importam:

- **de dados**: a instrução precisa de um registrador que a anterior ainda vai escrever;
- **de controle**: depois de um desvio, o processador não sabe qual instrução buscar.

## Conflito de dados e bolhas

```
add  t0, t1, t2     # escreve t0 no WB (ciclo 5)
sub  t3, t0, t4     # quer ler t0 no ID (ciclo 3)!
```

Sem nenhuma ajuda, o `sub` precisa **esperar** no ID até o `add` escrever t0 no WB (o banco escreve na primeira
metade do ciclo e lê na segunda, então WB e ID no mesmo ciclo funcionam). Cada ciclo de espera é uma **bolha**:
um estágio que passa vazio.

:::pipeline sem-forwarding
Sem forwarding: cada instrução que depende da anterior espera 2 ciclos repetindo o ID (listrado). Ligue o
**Forwarding** na barra e veja as bolhas sumirem.
```riscv
.text
    li   t1, 10
    li   t2, 20
    add  t0, t1, t2
    sub  t3, t0, t1
    or   t4, t3, t0
```
:::

## Forwarding (adiantamento)

O valor de `t0` já existe no **fim do EX** do `add`, só não foi escrito no banco ainda. O **forwarding** leva o
resultado direto dos registradores de pipeline (EX/MEM ou MEM/WB) para a entrada da ULA da instrução seguinte. Com
ele, contas seguidas da ULA não param nunca.

## Load-use: a bolha que sobra

O `lw` só tem o valor no **fim do MEM**. A instrução logo depois, que usa o valor no EX, chega lá um ciclo cedo
demais: mesmo com forwarding, sobra **1 bolha**.

:::pipeline
Um load seguido do uso: veja o ⚠ na instrução parada e o ⇠ (operando adiantado). Edite o programa: mova o
`li t3, 0` para logo depois do `lw` e a bolha some.
```riscv
.text
    la   t0, x
    lw   t1, 0(t0)
    add  t2, t1, t1
    li   t3, 0
.data
x: .word 21
```
:::

O compilador (ou você) pode **reordenar** instruções independentes para colocar alguma coisa útil entre o load e
o uso. Isso se chama *escalonamento de instruções*.

:::quiz
Com forwarding, quantas bolhas tem `lw t1, 0(t0)` seguido de `addi t2, t1, 1`?
- [ ] 0
- [x] 1
- [ ] 2
---
O valor do load só sai no fim do MEM; o `addi` usaria no EX, um ciclo antes. Uma bolha, e depois o forwarding
MEM/WB → EX entrega o valor.
:::

## Conflito de controle

O desvio só é resolvido no **fim do EX** (é lá que a ULA compara). Até lá, o pipeline já buscou mais duas
instruções. O que fazer com elas?

- **Esperar** (sem predição): não buscar nada até saber. Custa 2 ciclos em **todo** desvio.
- **Prever "não tomado"**: continuar buscando em PC + 4. Se o desvio não for tomado, nada se perde; se for, as
  duas instruções buscadas são **descartadas** (*flush*) e perdemos 2 ciclos.
- **Predição dinâmica**: uma tabela lembra o que cada desvio fez. Com **1 bit**, prevê o que aconteceu da última
  vez; com **2 bits** (um contador de 0 a 3), só muda de ideia depois de errar duas vezes seguidas. Saltos (`j`,
  `jal`) também entram na tabela: na segunda vez, o alvo já é conhecido.

:::pipeline 2-bits
Um laço dentro de outro. Troque a predição na barra e compare as **previsões erradas**: o laço de dentro sai
sempre do mesmo jeito, e o preditor de 2 bits não esquece o padrão a cada saída como o de 1 bit.
```riscv
.text
    li   s0, 3
fora:
    li   t0, 0
dentro:
    addi t0, t0, 1
    li   t1, 3
    blt  t0, t1, dentro
    addi s0, s0, -1
    bnez s0, fora
```
:::

:::nota O modelo do site
O diagrama segue o pipeline clássico dos livros: operandos usados no EX (inclusive o dado do `sw` e a comparação
do desvio), desvio resolvido no fim do EX e 2 ciclos perdidos a cada previsão errada. Processadores de verdade
resolvem o desvio mais cedo (no ID) e têm preditores bem mais espertos, mas as contas são as mesmas.
:::

:::erro-comum Contar as bolhas duas vezes
Quando uma instrução para no ID, a seguinte também para (no IF): ela não pode entrar no ID ocupado. Isso **não**
é outra bolha: é a mesma, que empurra todo mundo atrás. O total de ciclos é n + 4 + bolhas.
:::
