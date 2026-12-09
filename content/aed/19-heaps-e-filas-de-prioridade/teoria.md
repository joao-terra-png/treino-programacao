Uma **fila de prioridade** guarda elementos e sempre entrega o de maior prioridade: o menor (heap de mínimo) ou o
maior (heap de máximo). Operações: inserir, ver o topo e remover o topo. Ela está em Dijkstra, Prim, simulações de
eventos, escalonadores de processos, Huffman…

## Heap binário

Um **heap de mínimo** é uma árvore binária **completa** em que cada nó é ≤ que seus filhos. Não é uma árvore de busca:
irmãos não têm ordem entre si; só se sabe que o menor de todos está na raiz.

Por ser completa, ela mora num vetor: os filhos de `i` estão em `2i + 1` e `2i + 2`; o pai, em `(i − 1) / 2`.
Altura: ⌊log₂ n⌋ + 1.

- **Inserir**: põe no fim do vetor e **sobe** trocando com o pai enquanto for menor que ele. O(log n).
- **Remover o topo**: o último elemento vai para a raiz e **desce** trocando com o **menor** dos filhos enquanto for
  maior que ele. O(log n).

:::visualizar heap
Veja o vetor e a árvore ao mesmo tempo: os números `[i]` embaixo dos nós são as posições no vetor.
```entrada
42 17 30 8 25 12 5
3
mínimo no topo
```
:::

```c
void sobe(int *h, int i) {
    while (i > 0 && h[i] < h[(i - 1) / 2]) {
        troca(&h[i], &h[(i - 1) / 2]);
        i = (i - 1) / 2;
    }
}
```

:::lacuna
Complete a descida do heap de mínimo de tamanho `n`:
```c
void desce(int *h, int n, int i) {
    for (;;) {
        int m = i, e = 2 * i + 1, d = 2 * i + [[2]];
        if (e < n && h[e] < h[m]) m = e;
        if (d < n && h[d] [[<]] h[m]) m = d;
        if (m == [[i]]) return;
        troca(&h[i], &h[m]);
        i = m;
    }
}
```
:::

:::quiz
O vetor `3 5 4 9 6 8` é um heap de mínimo. Depois de inserir o 2, como fica?
- [ ] 2 3 5 4 9 6 8
- [x] 2 5 3 9 6 8 4
- [ ] 3 5 2 9 6 8 4
- [ ] 2 5 4 9 6 8 3
---
O 2 entra na posição 6; o pai (posição 2) é 4: troca. O novo pai (posição 0) é 3: troca. Resultado: 2 5 3 9 6 8 4.
:::

## Construir um heap em O(n)

Inserir n elementos um a um custa O(n log n). Mas dá para "consertar" um vetor qualquer chamando `desce` de
`n/2 − 1` até 0: a maioria dos nós está perto das folhas e desce pouco, e a soma dá O(n). É o primeiro passo do
**heap sort** (tópico 11).

:::preveja
```c
#include <stdio.h>

int h[7] = {9, 4, 7, 1, 8, 2, 6}, n = 7;

void desce(int i) {
    for (;;) {
        int m = i, e = 2 * i + 1, d = 2 * i + 2, t;
        if (e < n && h[e] < h[m]) m = e;
        if (d < n && h[d] < h[m]) m = d;
        if (m == i) return;
        t = h[i]; h[i] = h[m]; h[m] = t;
        i = m;
    }
}

int main(void) {
    for (int i = n / 2 - 1; i >= 0; i--) desce(i);
    for (int i = 0; i < n; i++) printf("%d ", h[i]);
    printf("\n");
    return 0;
}
```
```saida
1 4 2 9 8 7 6
```
:::

## Usos clássicos

- **k maiores** de um fluxo: um heap de **mínimo** com k elementos; quem chega maior que o topo entra e o topo sai.
  O(n log k).
- **Mediana corrente**: um heap de máximo com a metade menor e um de mínimo com a metade maior.
- **Juntar listas ordenadas**: o heap guarda o primeiro de cada lista.

:::erro-comum Achar que o heap está ordenado
Só o topo é garantido. `3 5 4 9 6 8` é um heap válido e não está ordenado. Para tirar tudo em ordem, remova o topo
n vezes (heap sort).
:::

:::erro-comum Descer trocando com o filho errado
No heap de mínimo, desça pelo **menor** dos filhos. Se trocar com o maior, o menor fica embaixo de alguém maior que
ele e a propriedade quebra.
:::

:::comparacao Python e C#
Python: `heapq` (heap de mínimo sobre uma lista: `heappush`, `heappop`, `heapify`); para máximo, guarde `-x`. C#:
`PriorityQueue<TElemento, TPrioridade>` (menor prioridade sai primeiro; passe um `Comparer` para inverter).
:::
