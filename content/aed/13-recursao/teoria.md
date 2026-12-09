Uma função recursiva resolve um problema chamando a si mesma num pedaço **menor** do mesmo problema. Duas partes
são obrigatórias:

- **caso base**: uma entrada pequena o bastante para responder direto (`n < 2`, vetor vazio, nó nulo);
- **passo recursivo**: reduz o problema e confia que a chamada menor devolve a resposta certa (é a indução da
  matemática: se vale para `n − 1`, vale para `n`).

## A pilha de chamadas

Cada chamada ganha um **quadro** na pilha com seus parâmetros e variáveis locais. A chamada de dentro termina
primeiro (LIFO), devolve o valor, e o quadro de quem chamou continua de onde parou.

:::visualizar fibonacci
Acompanhe a pilha e a árvore de chamadas de `fib(5)`. Repare quantas vezes `fib(2)` aparece na árvore.
```entrada
5
```
:::

A árvore de `fib(n)` ingênuo tem `2·fib(n + 1) − 1` nós: cresce como φⁿ ≈ 1,618ⁿ. Para `fib(40)` são mais de 300
milhões de chamadas, quase todas repetidas.

:::quiz
Quantas chamadas `fib(4)` faz no total (contando ela mesma), com `fib(n) = fib(n − 1) + fib(n − 2)` e caso base `n < 2`?
- [ ] 5
- [x] 9
- [ ] 8
- [ ] 15
---
fib(4) → fib(3) + fib(2); fib(3) → fib(2) + fib(1); cada fib(2) → fib(1) + fib(0). São 1 + 3 + 5 = 9 nós, ou
`2·fib(5) − 1 = 2·5 − 1`.
:::

## Memoização

Se a mesma chamada aparece várias vezes, guarde a resposta na primeira e devolva a guardada nas outras. A árvore
vira quase uma linha: `fib(n)` com memoização faz `2n − 1` chamadas, Θ(n).

:::visualizar fibonacci-memo
Compare o contador de chamadas com o da versão ingênua para o mesmo `n`.
```entrada
7
```
:::

```c
long long memo[91];          /* 0 = ainda não calculado (fib(k) > 0 para k ≥ 1) */

long long fib(int n) {
    if (n < 2) return n;
    if (memo[n] != 0) return memo[n];
    return memo[n] = fib(n - 1) + fib(n - 2);
}
```

Memoização é a porta de entrada da **programação dinâmica** (tópico 27): resolver cada subproblema uma vez só.

## Torre de Hanói

Mover `n` discos de A para C: mova `n − 1` para o auxiliar B, mova o maior para C, traga os `n − 1` de B para C.
O número de movimentos obedece `T(n) = 2T(n − 1) + 1`, `T(1) = 1`, ou seja, `T(n) = 2ⁿ − 1` — e não dá para fazer
com menos.

:::visualizar hanoi
Com 3 discos são 7 movimentos. Veja a pilha de chamadas crescer até `hanoi(1, …)` antes do primeiro movimento.
```entrada
3
```
:::

:::preveja
```c
#include <stdio.h>

int movimentos = 0;

void hanoi(int n, char de, char para, char aux) {
    if (n == 0) return;
    hanoi(n - 1, de, aux, para);
    movimentos++;
    hanoi(n - 1, aux, para, de);
}

int main(void) {
    hanoi(10, 'A', 'C', 'B');
    printf("%d\n", movimentos);
    return 0;
}
```
```saida
1023
```
:::

## Profundidade e estouro de pilha

Cada quadro ocupa memória. A pilha tem tamanho limitado (alguns MB): uma recursão com profundidade 10⁶ pode
estourar mesmo estando certa. Recursão em **profundidade log n** (busca binária, merge sort) é sempre segura;
profundidade `n` (percorrer uma lista recursivamente) merece cuidado, e pode virar um laço.

:::erro-comum Esquecer o caso base (ou não chegar nele)
`int f(int n) { return n * f(n - 1); }` nunca para. E `f(n)` com `n` negativo, num código que só testa
`n == 0`, também não: prefira `n <= 0`. O programa acaba com estouro de pilha (*stack overflow*).
:::

:::erro-comum Recalcular sem perceber
Duas chamadas recursivas sobre o mesmo pedaço (como `fib(n − 1) + fib(n − 2)`) costumam ser exponenciais. Antes de
escrever, pergunte: "quantas chamadas diferentes existem?". Se forem poucas, memoize.
:::

:::lacuna
Complete a potência rápida: `x^n = (x^(n/2))²`, vezes `x` se `n` for ímpar.
```c
long long pot(long long x, int n) {
    if (n == 0) return [[1]];
    long long m = pot(x, n [[/]] 2);
    return n % 2 == 0 ? m * m : m * m * [[x]];
}
```
:::

:::complexidade n nlogn n2 2n
A ingênua `fib` está perto de 2ⁿ; a memoizada é linear.
:::

:::comparacao Python e C#
Python limita a profundidade a 1000 por padrão (`sys.setrecursionlimit` muda) e tem `@functools.cache` para
memoizar uma função com uma linha. C# não tem limite fixo, mas a pilha é de ~1 MB: recursões muito fundas dão
`StackOverflowException`, que não dá para capturar.
:::
