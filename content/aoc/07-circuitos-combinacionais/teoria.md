Um circuito **combinacional** não tem memória: a saída depende só das entradas **deste instante** (ao contrário
dos sequenciais, do próximo tópico). Com portas e as técnicas dos tópicos anteriores montamos os blocos que
formam um processador.

## Multiplexador (mux)

Um mux 2:1 escolhe uma de duas entradas: com `S = 0` a saída é `A`; com `S = 1`, é `B`. A expressão sai direto da
descrição: `Y = S'A + SB`. Um mux 4:1 tem 2 bits de seleção, e assim por diante. No processador, muxes escolhem,
por exemplo, se o segundo operando da ULA vem de um registrador ou do imediato.

:::circuito
Mux 2:1. Mude S e veja qual entrada chega em Y.
```circuito
entrada S @ 20,20
entrada A @ 20,100
entrada B @ 20,180
n1 = not S @ 110,20
p1 = and n1 A @ 220,60
p2 = and S B @ 220,160
p3 = or p1 p2 @ 330,110
saida Y = p3 @ 450,110
```
:::

O **demultiplexador** faz o contrário: manda uma entrada para uma de várias saídas.

## Decodificador e codificador

Um **decodificador** `n:2ⁿ` acende exatamente uma das `2ⁿ` saídas, a do número da entrada: com `A1A0 = 10`, só
`Y2` vale 1. Cada saída é um mintermo: `Y2 = A1·A0'`. É o que escolhe qual registrador será escrito, ou qual
chip de memória responde a um endereço. O **codificador** faz o inverso (de "qual linha está ligada" para o
número).

## Somadores

Somar dois bits dá um bit de soma e um de **vai-um** (carry):

| A | B | S | C |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

`S = A ⊕ B` e `C = AB`: é o **meio somador**. Para somar números de vários bits, cada coluna também recebe o
vai-um da anterior: o **somador completo** tem três entradas (`A`, `B`, `Ci`), `S = A ⊕ B ⊕ Ci` e
`Co = AB + Ci(A ⊕ B)` (a função maioria!).

:::circuito
Somador completo com dois meio somadores e um OU. Teste `A = B = Ci = 1`: soma 3 = `11₂`.
```circuito
entrada A @ 20,20
entrada B @ 20,100
entrada Ci @ 20,200
x1 = xor A B @ 130,40
a1 = and A B @ 130,120
x2 = xor x1 Ci @ 260,60
a2 = and x1 Ci @ 260,170
o1 = or a1 a2 @ 380,150
saida S = x2 @ 500,60
saida Co = o1 @ 500,150
```
:::

Ligando `n` somadores completos em fila (o `Co` de um no `Ci` do próximo) temos o **ripple-carry**: simples, mas
o último bit espera o vai-um atravessar todos os outros. O **carry-lookahead** calcula os vai-uns em paralelo a
partir de "gera" (`Gᵢ = AᵢBᵢ`) e "propaga" (`Pᵢ = Aᵢ ⊕ Bᵢ`): `C₁ = G₀ + P₀C₀`, `C₂ = G₁ + P₁G₀ + P₁P₀C₀`… Mais
portas, muito menos atraso.

:::quiz
Num somador ripple-carry de 32 bits, por que a soma demora mais que num de 8 bits?
- [ ] Porque tem mais portas
- [x] Porque o vai-um pode ter de atravessar todos os 32 somadores
- [ ] Porque o XOR é lento
---
O pior caso (por exemplo `0xFFFFFFFF + 1`) faz o vai-um passar por todas as colunas, uma depois da outra. O atraso
cresce com o número de bits; o carry-lookahead resolve isso.
:::

## Comparador e ULA

Um **comparador** diz se `A > B`, `A = B` ou `A < B`. Para 1 bit: igual é `(A ⊕ B)'`, maior é `AB'` e menor é
`A'B`. Para vários bits, compara-se do mais significativo para o menos (ou subtrai-se e olha o sinal).

A **ULA** (unidade lógica e aritmética) junta tudo: calcula E, OU, soma, subtração… em paralelo e um **mux**
escolhe qual resultado sai, conforme o código da operação. Subtrair é somar com o `B` invertido e `Ci = 1`
(complemento de dois). É a ULA que executa `add`, `sub`, `and`, `or`, `slt` do RISC-V.
