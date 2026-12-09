Três técnicas transformam muitos problemas O(n²) sobre vetores em O(n). Todas evitam **recomeçar** a conta: cada
passo reaproveita o anterior.

## Dois ponteiros

Num vetor **ordenado**, procurar um par com soma `x`: `i` no começo, `j` no fim. Se `v[i] + v[j] < x`, o `v[i]` não
forma par com ninguém (o maior parceiro possível já é `v[j]`), então `i++`; se for maior, `j--`. Cada passo descarta
um elemento: O(n), contra O(n²) testando todos os pares.

:::visualizar dois-ponteiros
Acompanhe `i` e `j` e a explicação de **por que** cada um pode andar.
```entrada
1 3 4 6 8 11 13 15
19
```
:::

Variações: remover repetidos de um vetor ordenado (um ponteiro lê, outro escreve), juntar dois vetores ordenados,
inverter um vetor, o "contêiner com mais água".

## Janela deslizante

Para trechos **seguidos** de tamanho `k`: a soma da próxima janela é a da anterior, **mais** o que entra e **menos**
o que sai. O(n) em vez de O(n·k).

:::visualizar janela-deslizante
Repare que a soma nunca é refeita do zero.
```entrada
4 2 12 3 8 1 9 6 2
3
```
:::

A janela também pode ter **tamanho variável**: avance o fim sempre; avance o início enquanto a janela estiver
"demais" (soma ≥ S, letra repetida…). Como cada posição entra e sai uma vez, continua O(n).

:::erro-comum Janela variável com números negativos
"Tirar o início diminui a soma" só vale com números **positivos**. Com negativos, a janela variável dá respostas
erradas: use somas de prefixos.
:::

## Somas de prefixos

`p[0] = 0` e `p[i + 1] = p[i] + v[i]`. Depois, a soma de qualquer trecho `v[a..b]` é `p[b + 1] − p[a]`, em O(1).
Montar custa O(n) uma vez; útil quando há **muitas** perguntas sobre o mesmo vetor.

:::visualizar soma-de-prefixos
Veja `p` sendo montado e depois as consultas de trechos de tamanho 3.
```entrada
3 1 4 1 5 9 2 6
3
```
:::

Combinada com uma tabela de dispersão, conta trechos com soma exatamente `k` em O(n): o trecho `(i, j]` soma `k`
quando `p[i] = p[j] − k`. Em duas dimensões, `P[i][j]` = soma do retângulo `[0, i) × [0, j)` e qualquer retângulo sai
com quatro termos.

:::quiz
`v = 2 −1 3 5 −2`. Quanto vale `p` e qual a soma de `v[1..3]`?
- [x] p = 0 2 1 4 9 7; soma 7
- [ ] p = 2 1 4 9 7; soma 7
- [ ] p = 0 2 1 4 9 7; soma 8
- [ ] p = 0 2 1 4 9 7; soma 2
---
`p[4] − p[1] = 9 − 2 = 7` (−1 + 3 + 5). `p` tem n + 1 posições, começando com 0.
:::

:::preveja
```c
#include <stdio.h>

int main(void) {
    int v[] = {1, 2, 3, 4, 5, 6, 7, 8}, n = 8, x = 10, pares = 0;
    int i = 0, j = n - 1;
    while (i < j) {
        int s = v[i] + v[j];
        if (s == x) { pares++; i++; j--; }
        else if (s < x) i++;
        else j--;
    }
    printf("%d\n", pares);
    return 0;
}
```
```saida
3
```
:::

:::lacuna
Maior soma de `k` seguidos com janela deslizante:
```c
int soma = 0;
for (int i = 0; i < k; i++) soma += v[i];
int melhor = soma;
for (int i = k; i < n; i++) {
    soma += v[i] - v[i - [[k]]];
    if (soma > melhor) melhor = [[soma]];
}
```
:::

:::comparacao Python e C#
Python: `itertools.accumulate(v, initial=0)` monta os prefixos; fatias como `sum(v[a:b])` são O(b − a), não O(1).
C#: não há `accumulate`; um laço simples. Para contar prefixos, `Dictionary<long, int>`.
:::
