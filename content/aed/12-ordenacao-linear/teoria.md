Todos os algoritmos até aqui decidem a ordem **comparando** pares de elementos. Este tópico mostra que nenhum
deles pode ser melhor que Θ(n log n) no pior caso — e como sair desse limite quando os valores têm uma forma
conhecida (inteiros num intervalo pequeno, por exemplo).

## O limite inferior Ω(n log n)

Um algoritmo baseado em comparações pode ser visto como uma **árvore de decisão**: cada nó é uma pergunta
"`v[i] < v[j]`?" com dois ramos, e cada folha é uma ordem final. Para ordenar qualquer entrada, a árvore precisa
de pelo menos uma folha para cada uma das `n!` permutações. Uma árvore binária de altura `h` tem no máximo `2^h`
folhas, então:

`2^h ≥ n!`  →  `h ≥ log₂(n!) ≈ n log₂ n − 1,44n = Ω(n log n)`.

A altura é o número de comparações no pior caso. Merge sort e heap sort atingem esse limite: são **ótimos**.

:::quiz
Quantas comparações, no mínimo, qualquer algoritmo baseado em comparações precisa no pior caso para ordenar 3
elementos?
- [ ] 2
- [x] 3
- [ ] 6
---
`3! = 6` ordens possíveis; com 2 comparações dá para distinguir no máximo 2² = 4. Com 3, até 8 ≥ 6.
:::

## Counting sort

Se os valores são inteiros de 0 a `k`, **conte** quantas vezes cada um aparece e escreva-os em ordem. Nenhuma
comparação entre elementos: Θ(n + k). Ótimo quando `k` é da ordem de `n` (notas de 0 a 10, idades, dígitos).

:::visualizar counting-sort
O vetor `cont` é indexado pelo **valor**. Na versão estável (a que leva registros junto), as contagens acumuladas
dão a posição final de cada valor.
:::

## Radix sort

Para números com muitos dígitos (ou textos de tamanho fixo), ordene **dígito por dígito**, do menos significativo
para o mais, com um counting sort **estável** em cada passada. Com `d` dígitos na base `b`: Θ(d·(n + b)). Para
inteiros de 32 bits em base 256 são 4 passadas lineares.

:::visualizar radix-sort
A estabilidade é essencial: ao ordenar pelas dezenas, dois números com a mesma dezena precisam manter a ordem que
as unidades deram.
:::

:::quiz
Por que o radix sort começa pelo dígito **menos** significativo?
- [ ] Por acaso: tanto faz a ordem
- [x] Porque cada passada estável preserva a ordem das passadas anteriores, e a última (mais significativa) decide
- [ ] Porque os dígitos da direita são menores
---
Depois da última passada (o dígito mais significativo), empates nesse dígito ficam na ordem dada pelos dígitos
menores — exatamente a ordem certa.
:::

## Estabilidade e in-place, de novo

| Algoritmo | Tempo | Memória extra | Estável | Compara? |
|---|---|---|---|---|
| Insertion | Θ(n²) | Θ(1) | sim | sim |
| Merge | Θ(n log n) | Θ(n) | sim | sim |
| Quick | Θ(n log n) médio | Θ(log n) | não | sim |
| Heap | Θ(n log n) | Θ(1) | não | sim |
| Counting | Θ(n + k) | Θ(n + k) | sim | **não** |
| Radix | Θ(d(n + b)) | Θ(n + b) | sim | **não** |

:::preveja
Ordenando estes pares **pela nota** com um algoritmo estável, em que ordem saem os nomes?
```c
#include <stdio.h>

typedef struct { char nome; int nota; } Par;

int main(void) {
    Par v[] = {{'A', 7}, {'B', 5}, {'C', 7}, {'D', 5}, {'E', 9}};
    int n = 5;
    for (int i = 1; i < n; i++) {             /* insertion sort: estável */
        Par x = v[i];
        int j = i - 1;
        while (j >= 0 && v[j].nota > x.nota) { v[j + 1] = v[j]; j--; }
        v[j + 1] = x;
    }
    for (int i = 0; i < n; i++) printf("%c%d ", v[i].nome, v[i].nota);
    printf("\n");
    return 0;
}
```
```saida
B5 D5 A7 C7 E9 
```
:::

:::erro-comum Counting sort com valores muito espalhados
Para ordenar 10 números entre 0 e 10⁹, o vetor de contagem teria um bilhão de posições: Θ(n + k) com `k` enorme
é muito pior que n log n. Ordenação linear só vale quando o intervalo de chaves é pequeno (ou, no radix, quando
o número de dígitos é pequeno).
:::

:::comparacao Python e C#
As ordenações das bibliotecas são por comparação (Timsort no Python, introsort no C#). Counting e radix aparecem
quando se conhece a forma das chaves — bancos de dados, placas de vídeo e ordenação de strings de DNA usam muito.
:::
