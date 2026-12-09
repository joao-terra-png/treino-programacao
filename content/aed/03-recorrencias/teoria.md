O custo de um algoritmo recursivo é descrito por uma **recorrência**: o custo para `n` em função do custo
para entradas menores. O merge sort divide o vetor em duas metades, ordena cada uma e intercala (custo `n`):

`T(n) = 2·T(n/2) + n`, com `T(1) = 1`.

Resolver a recorrência é achar uma fórmula fechada (ou pelo menos a ordem Θ).

## Método da substituição (expandir)

Desenrole até ver o padrão:

```
T(n) = 2T(n/2) + n
     = 2[2T(n/4) + n/2] + n      = 4T(n/4) + 2n
     = 4[2T(n/8) + n/4] + 2n     = 8T(n/8) + 3n
     = 2^k · T(n/2^k) + k·n
```

Com `2^k = n` (k = log₂ n): `T(n) = n·T(1) + n·log₂ n = n log₂ n + n = Θ(n log n)`.

O mesmo vale para a busca binária, `T(n) = T(n/2) + 1`: `T(n) = T(n/2^k) + k = Θ(log n)`.

## Árvore de recursão

Desenhe as chamadas: cada nó é um subproblema, com o trabalho feito **fora** das chamadas recursivas. Some o
custo de cada nível e multiplique pelo número de níveis. No merge sort, o nível `i` tem `2^i` nós de tamanho
`n/2^i`: cada nível custa `n`, e há `log₂ n + 1` níveis.

:::teorema-mestre 2 2 1
Comece com o merge sort (a = 2, b = 2, k = 1) e veja a árvore: todos os níveis custam o mesmo. Depois tente
`a = 1, b = 2, k = 0` (busca binária), `a = 4, b = 2, k = 1` (as folhas dominam) e `a = 2, b = 2, k = 2` (a raiz
domina).
:::

## Teorema Mestre

Para `T(n) = a·T(n/b) + Θ(n^k)`, com `a ≥ 1` e `b > 1`, compare `k` com `c = log_b a`:

| Caso | Condição | Resultado | Quem domina |
|---|---|---|---|
| 1 | k < c | Θ(n^c) | as folhas |
| 2 | k = c | Θ(n^k · log n) | todos os níveis iguais |
| 3 | k > c | Θ(n^k) | a raiz |

:::quiz
`T(n) = 8T(n/2) + n²` (multiplicação de matrizes ingênua por divisão e conquista) é:
- [ ] Θ(n² log n)
- [x] Θ(n³)
- [ ] Θ(n²)
---
`c = log₂ 8 = 3 > k = 2`: caso 1, as folhas dominam: Θ(n³). (O algoritmo de Strassen faz 7 chamadas em vez de 8:
Θ(n^log₂7) ≈ Θ(n^2,81).)
:::

:::quiz
`T(n) = 3T(n/3) + n` é:
- [x] Θ(n log n)
- [ ] Θ(n)
- [ ] Θ(n^1,58)
---
`c = log₃ 3 = 1 = k`: caso 2.
:::

## Recorrências que o Teorema Mestre não resolve

O teorema exige subproblemas de tamanho `n/b`. Quando o tamanho diminui de uma **constante**, expanda:

- `T(n) = T(n − 1) + 1` (fatorial recursivo, busca linear recursiva): `T(n) = n` → Θ(n).
- `T(n) = T(n − 1) + n` (pior caso do quick sort): `n + (n−1) + … + 1` → Θ(n²).
- `T(n) = T(n − 1) + T(n − 2) + 1` (Fibonacci ingênuo): cresce como o próprio Fibonacci, Θ(φⁿ) com φ ≈ 1,618.

:::preveja
Quantas chamadas faz `f(4)`?
```c
#include <stdio.h>

int chamadas = 0;

int f(int n) {
    chamadas++;
    if (n < 2) return n;
    return f(n - 1) + f(n - 2);
}

int main(void) {
    int r = f(4);
    printf("%d %d\n", r, chamadas);
    return 0;
}
```
```saida
3 9
```
:::

:::erro-comum Contar só as chamadas e esquecer o trabalho de cada uma
`T(n) = 2T(n/2) + 1` e `T(n) = 2T(n/2) + n` têm as mesmas chamadas, mas a primeira é Θ(n) e a segunda Θ(n log n):
o trabalho feito em cada chamada (fora da recursão) muda tudo.
:::
