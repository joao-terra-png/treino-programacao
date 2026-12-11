Um circuito digital trabalha com sinais que só valem **0** ou **1**. As **portas lógicas** são os blocos mais
simples: recebem bits e devolvem um bit. A **álgebra booleana** é a matemática para escrever e simplificar o que
um circuito faz.

## As portas

| porta | expressão | vale 1 quando… |
|---|---|---|
| NÃO (NOT) | `A'` | A = 0 |
| E (AND) | `A·B` ou `AB` | as duas entradas são 1 |
| OU (OR) | `A + B` | pelo menos uma é 1 |
| NÃO-E (NAND) | `(AB)'` | alguma entrada é 0 |
| NÃO-OU (NOR) | `(A + B)'` | as duas são 0 |
| OU exclusivo (XOR) | `A ⊕ B` | as entradas são diferentes |
| XNOR | `(A ⊕ B)'` | as entradas são iguais |

A bolinha na saída do desenho significa "negado". Nesta trilha escrevemos `'` depois de uma variável para NÃO,
letras juntas para E e `+` para OU: `AB' + C` é "(A e não B) ou C".

:::circuito
Clique nas entradas A e B para trocar os valores e veja os fios acenderem. Arraste as peças; clique num pino de
saída (à direita) e depois num de entrada (à esquerda) para ligar. Embaixo aparecem a expressão e a
tabela-verdade.
```circuito
entrada A @ 20,30
entrada B @ 20,130
p1 = and A B @ 150,20
p2 = or A B @ 150,90
p3 = xor A B @ 150,160
saida E = p1 @ 300,20
saida OU = p2 @ 300,90
saida XOR = p3 @ 300,160
```
:::

## Tabela-verdade

Uma função de `n` entradas tem `2ⁿ` combinações. A tabela-verdade lista todas, numa ordem fixa (contando em
binário), e diz a saída de cada uma. Cada linha é um **mintermo**, numerado pelo valor binário das entradas:
na linha `A = 1, B = 0, C = 1` está o mintermo `101₂ = 5`. Escrevemos uma função dizendo em quais mintermos ela
vale 1: `F = Σm(3, 5, 6, 7)`.

## Leis da álgebra booleana

| lei | E | OU |
|---|---|---|
| identidade | `A·1 = A` | `A + 0 = A` |
| anulação | `A·0 = 0` | `A + 1 = 1` |
| idempotência | `A·A = A` | `A + A = A` |
| complemento | `A·A' = 0` | `A + A' = 1` |
| absorção | `A(A + B) = A` | `A + AB = A` |
| distributiva | `A(B + C) = AB + AC` | `A + BC = (A + B)(A + C)` |
| **De Morgan** | `(AB)' = A' + B'` | `(A + B)' = A'B'` |

De Morgan diz que dá para trocar E por OU **negando tudo**. Exemplo de simplificação:

```
F = A'B' + A'B          (põe A' em evidência)
  = A'(B' + B)          (complemento: B' + B = 1)
  = A'
```

:::quiz
Quanto vale `(A' + B')'`?
- [x] `AB`
- [ ] `A + B`
- [ ] `A'B'`
- [ ] `(AB)'`
---
Por De Morgan, `(A' + B')' = A''·B'' = AB`. É por isso que uma NAND é um "OU de negados".
:::

## NAND e NOR são universais

Só com portas NAND dá para fazer **qualquer** circuito (o mesmo vale para NOR). NÃO: `(AA)' = A'`. E: uma NAND
seguida de outra NAND como NÃO. OU: por De Morgan, `A + B = (A'B')'`, uma NAND das entradas negadas. É assim que
muitos chips são fabricados: um tipo só de porta, repetido.

:::circuito
Um XOR feito só com quatro NAND. Confira na tabela que `S = A ⊕ B`.
```circuito
entrada A @ 20,30
entrada B @ 20,130
p1 = nand A B @ 120,80
p2 = nand A p1 @ 230,30
p3 = nand p1 B @ 230,130
p4 = nand p2 p3 @ 340,80
saida S = p4 @ 460,80
```
:::
