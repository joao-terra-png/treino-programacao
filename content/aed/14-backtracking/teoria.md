**Backtracking** é a busca exaustiva organizada: construímos a solução um pedaço por vez e, quando um pedaço não
serve, **desfazemos** a última escolha e tentamos a próxima. É uma DFS na árvore de decisões.

```c
void tenta(estado parcial) {
    if (completo) { usa a solução; return; }
    for (cada escolha possível agora) {
        if (escolha não serve) continue;     /* poda */
        faz a escolha;
        tenta(estado com a escolha);
        desfaz a escolha;                    /* o "back" do backtracking */
    }
}
```

## Permutações

Na posição `k`, tentamos cada número ainda não usado. A árvore tem `n!` folhas; tentando os números em ordem
crescente, as permutações saem em ordem lexicográfica.

:::visualizar permutacoes
Veja o vetor `atual` e a árvore de decisões: cada caminho da raiz a uma folha é uma permutação.
```entrada
3
```
:::

:::quiz
Quantas folhas tem a árvore de decisões das permutações de 5 elementos?
- [ ] 25
- [ ] 32
- [x] 120
- [ ] 3125
---
5 escolhas para a 1ª posição, 4 para a 2ª, … : 5! = 120.
:::

## N rainhas e a poda

Pôr `n` rainhas num tabuleiro `n × n` sem ataques: uma rainha por linha, e para cada linha tentamos as colunas. A
**poda** corta um ramo assim que uma rainha é atacada — sem ela, testaríamos `nⁿ` tabuleiros (16,7 milhões para
n = 8); com ela, só alguns milhares de nós.

:::visualizar n-rainhas
Repare nos momentos em que uma linha não tem coluna livre e o algoritmo volta (a rainha da linha de cima muda).
```entrada
5
```
:::

Para saber se uma casa é atacada em O(1), guarde vetores de "ocupado": coluna `c`, diagonal `lin + col` e
antidiagonal `lin − col` (constantes em cada diagonal).

:::preveja
```c
#include <stdio.h>

int n = 6, col[6], d1[11], d2[11], solucoes = 0;

void tenta(int lin) {
    if (lin == n) { solucoes++; return; }
    for (int c = 0; c < n; c++) {
        if (col[c] || d1[lin + c] || d2[lin - c + n - 1]) continue;
        col[c] = d1[lin + c] = d2[lin - c + n - 1] = 1;
        tenta(lin + 1);
        col[c] = d1[lin + c] = d2[lin - c + n - 1] = 0;
    }
}

int main(void) {
    tenta(0);
    printf("%d\n", solucoes);
    return 0;
}
```
```saida
4
```
:::

## Subconjuntos

Cada elemento tem duas escolhas, leva ou não leva: 2ⁿ folhas. Com números positivos, se a soma parcial já passou do
alvo, nenhuma folha abaixo serve — mais uma poda.

:::erro-comum Esquecer de desfazer
Se `usado[i] = 1` não volta a 0 depois da chamada, os ramos seguintes acham que `i` ainda está em uso e somem
soluções. Todo "faz" precisa do seu "desfaz" (ou passe o estado por cópia).
:::

:::erro-comum Gerar repetidos
Escolher "2 depois 5" e "5 depois 2" gera o mesmo conjunto duas vezes. Para combinações, a próxima escolha começa
**depois** da anterior (`for (i = inicio; …)` com `escolhe(i + 1)`).
:::

:::nota Quando usar
Backtracking é exponencial no pior caso; serve quando `n` é pequeno (até ~20 para subconjuntos, ~10 para
permutações) ou quando a poda corta quase tudo. Se os subproblemas se repetem, a programação dinâmica costuma ser
muito melhor.
:::

:::comparacao Python e C#
Python tem `itertools.permutations`, `combinations` e `product`, que geram na mesma ordem lexicográfica. Em C#, o
mais comum é escrever o backtracking à mão, como aqui.
:::
