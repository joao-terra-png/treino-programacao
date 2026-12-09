Procurar um valor é a operação mais comum que existe. Quanto custa depende do que sabemos sobre os dados.

## Busca linear

Sem saber nada (vetor em qualquer ordem), não há atalho: olhamos um por um. Pior caso Θ(n).

:::visualizar busca-linear
Procure um valor que existe e um que não existe.
:::

## Busca binária

Se o vetor está **ordenado**, comparar `x` com o elemento do meio descarta metade do vetor de uma vez. Depois de
`k` comparações sobram `n/2^k` candidatos: em ≈ log₂ n passos acabou. Para um milhão de elementos, 20
comparações em vez de um milhão.

:::visualizar busca-binaria
Acompanhe `ini`, `fim` e `meio`. Mude para "primeira ocorrência" e procure o 8: ao achar, a busca **não para**,
guarda a posição e continua à esquerda.
:::

```c
int busca_binaria(const int *v, int n, int x) {
    int ini = 0, fim = n - 1;
    while (ini <= fim) {                        /* invariante: se x está em v, está em v[ini..fim] */
        int meio = ini + (fim - ini) / 2;
        if (v[meio] == x) return meio;
        if (v[meio] < x) ini = meio + 1;
        else fim = meio - 1;
    }
    return -1;
}
```

:::erro-comum `(ini + fim) / 2` estourando
Com índices perto de 2³¹ (vetores gigantes), `ini + fim` passa do maior `int`. `ini + (fim − ini) / 2` dá o mesmo
resultado sem estourar. Esse bug ficou anos na biblioteca do Java.
:::

:::erro-comum Laço infinito por um
Com `ini = meio` (em vez de `meio + 1`) e `meio` arredondado para baixo, quando `fim = ini + 1` o `meio` é `ini`
de novo e nada muda: laço infinito. Em toda variante, confira que o intervalo **sempre diminui**.
:::

:::quiz
No máximo quantas comparações com o meio a busca binária faz num vetor ordenado de 1000 elementos?
- [ ] 500
- [ ] 100
- [x] 10
- [ ] 1000
---
2¹⁰ = 1024 ≥ 1000: cada comparação divide o intervalo ao meio, então ⌈log₂ 1001⌉ = 10.
:::

## Primeira e última ocorrência

Com repetições, a busca simples devolve **alguma** ocorrência. Para a primeira, use a variante "primeira posição
com `v[i] ≥ x`" (*lower bound*): o intervalo é `[ini, fim)` e, se `v[meio] < x`, `ini = meio + 1`; senão,
`fim = meio`. A última ocorrência de `x` é a primeira posição com `v[i] ≥ x + 1`, menos 1. Contar quantas vezes
`x` aparece custa O(log n), não O(n).

:::quiz
`v = 1 3 3 3 5 8` e `x = 3`. Quanto valem o *lower bound* de 3 e o de 4?
- [x] 1 e 4
- [ ] 1 e 3
- [ ] 3 e 4
---
Primeira posição com `v[i] ≥ 3` é 1; com `v[i] ≥ 4` é 4 (o 5). Então o 3 aparece `4 − 1 = 3` vezes.
:::

## Busca na resposta

A busca binária funciona sobre qualquer coisa **monótona**, não só vetores. Se uma pergunta "dá para fazer com
limite L?" tem resposta não → não → … → sim → sim conforme L cresce, busque o primeiro "sim":

- a raiz quadrada inteira de `n`: o maior `r` com `r² ≤ n`;
- dividir livros entre alunos minimizando o máximo de páginas: "dá para ninguém ler mais que L?";
- a menor velocidade para chegar a tempo, a menor capacidade de um caminhão para levar tudo em k viagens…

Custo: O(log(intervalo de respostas)) vezes o custo de **verificar** um L.

:::preveja
```c
#include <stdio.h>

int main(void) {
    long long n = 1000000, ini = 0, fim = n;
    int passos = 0;
    while (ini < fim) {                       /* maior r com r * r <= n */
        long long meio = ini + (fim - ini + 1) / 2;
        if (meio * meio <= n) ini = meio; else fim = meio - 1;
        passos++;
    }
    printf("%lld em %d passos\n", ini, passos);
    return 0;
}
```
```saida
1000 em 20 passos
```
:::

:::comparacao Python e C#
Python: `bisect.bisect_left(v, x)` é o *lower bound* e `bisect_right` o *upper bound*; `math.isqrt(n)` é a raiz
inteira. C#: `Array.BinarySearch(v, x)` e `List<T>.BinarySearch` (devolvem o complemento `~i` da posição de
inserção quando não acham).
:::
