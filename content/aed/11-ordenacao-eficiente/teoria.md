Os três algoritmos deste tópico chegam a Θ(n log n) — e, como mostra o próximo tópico, isso é o melhor possível
para quem ordena comparando. Para um milhão de elementos: ≈ 2·10⁷ operações em vez de 10¹².

## Merge sort (intercalação)

**Divisão e conquista**: divida o vetor ao meio, ordene cada metade (recursivamente) e **intercale** as duas
metades ordenadas numa só, olhando sempre o menor dos dois primeiros. Intercalar custa Θ(n), e
`T(n) = 2T(n/2) + n = Θ(n log n)` — em **qualquer** caso.

:::visualizar merge-sort
Repare no vetor auxiliar: o merge sort não é in-place (usa Θ(n) de memória extra). Em troca, é estável e sempre
n log n.
:::

## Quick sort

Escolha um **pivô** e **particione**: os menores (ou iguais) para a esquerda, os maiores para a direita; o pivô fica
no lugar final. Depois ordene cada lado recursivamente. Não há intercalação: o trabalho está todo na partição.

```c
int particiona(int *v, int ini, int fim) {     /* Lomuto, pivô = v[fim] */
    int p = v[fim], i = ini - 1;
    for (int j = ini; j < fim; j++)
        if (v[j] <= p) { i++; troca(&v[i], &v[j]); }
    troca(&v[i + 1], &v[fim]);
    return i + 1;
}

void quick_sort(int *v, int ini, int fim) {
    if (ini >= fim) return;
    int q = particiona(v, ini, fim);
    quick_sort(v, ini, q - 1);
    quick_sort(v, q + 1, fim);
}
```

O custo depende do pivô. Se ele divide ao meio, `T(n) = 2T(n/2) + n = Θ(n log n)`. Se é sempre o menor ou o
maior, `T(n) = T(n − 1) + n = Θ(n²)` — e isso acontece com **pivô = último num vetor já ordenado**.

:::visualizar quick-sort
Troque o pivô entre "último", "meio" e "mediana de três" e veja o contador de profundidade. Teste com um vetor já
ordenado:
```entrada
1 2 3 4 5 6 7 8 9 10 11 12
último
```
:::

Na prática o quick sort costuma ser o mais rápido (in-place, acessa a memória em sequência), desde que o pivô seja
bem escolhido: meio, mediana de três ou aleatório.

## Heap sort

Um **max-heap** é uma árvore binária guardada num vetor (os filhos de `i` são `2i + 1` e `2i + 2`) em que cada
pai é ≥ que os filhos: o maior está na raiz, `v[0]`. O heap sort constrói o heap em Θ(n) e depois, `n − 1` vezes,
troca a raiz com o último e "desce" a nova raiz (Θ(log n)). Θ(n log n) no pior caso **e** in-place — mas não é
estável. Heaps voltam na parte 2 como filas de prioridade.

:::visualizar heap-sort
A árvore e o vetor são o mesmo dado visto de dois jeitos.
:::

## A corrida

:::corrida insertion-sort merge-sort
Mesma entrada, mesmo relógio (cada passo é uma comparação ou movimento). Troque os corredores: compare o
quick sort com o heap sort, e o bubble com qualquer um dos eficientes.
:::

| Algoritmo | Melhor | Médio | Pior | Memória extra | Estável |
|---|---|---|---|---|---|
| Merge | n log n | n log n | n log n | Θ(n) | sim |
| Quick | n log n | n log n | **n²** | Θ(log n) (a pilha) | não |
| Heap | n log n | n log n | n log n | Θ(1) | não |

:::quiz
Qual escolher para ordenar registros por data **mantendo** a ordem dos que têm a mesma data, com garantia de
n log n?
- [x] Merge sort
- [ ] Quick sort
- [ ] Heap sort
---
É o único dos três que é estável. (Por isso o Timsort do Python e o `OrderBy` do C# são baseados em merge.)
:::

:::quiz
`T(n) = T(n − 1) + n` descreve o quick sort quando:
- [ ] o pivô divide sempre ao meio
- [x] o pivô é sempre o menor ou o maior elemento
- [ ] o vetor tem elementos repetidos
---
A partição separa 0 de um lado e `n − 1` do outro: n + (n − 1) + … = Θ(n²).
:::

:::medicao insertion merge quick heap
Os três eficientes quase se sobrepõem; o insertion sort decola. Em "tempo", veja qual é o mais rápido no seu
navegador.
:::
