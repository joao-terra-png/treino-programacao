Uma **árvore geradora** de um grafo conexo não dirigido escolhe `V − 1` arestas que ligam todos os vértices sem
formar ciclo. A **mínima** (AGM, ou MST em inglês) é a de menor peso total: o jeito mais barato de ligar cidades com
cabos, de projetar uma rede elétrica, de agrupar pontos próximos.

## A propriedade do corte

Divida os vértices em dois grupos quaisquer. A aresta **mais leve** que atravessa a divisão está em alguma AGM.
(Se uma AGM não a usasse, trocar a aresta que atravessa no caminho dela pela mais leve daria uma árvore mais barata
ou igual.) Os dois algoritmos clássicos são gulosos que aplicam essa propriedade.

## Prim

Cresce **uma** árvore a partir de um vértice. A cada passo, entra o vértice de fora ligado à árvore pela aresta mais
leve (o corte é "árvore × resto"). É o Dijkstra com outra conta: `chave[v]` é o peso da melhor aresta de `v` até a
árvore, não a distância até a origem.

:::visualizar prim
Em cima dos vértices de fora, a melhor ligação com a árvore até agora. Mude pesos e veja a árvore mudar.
```entrada
A-B:4 A-D:2 B-C:5 B-D:1 B-E:6 C-E:8 C-F:3 D-E:7 E-F:2
```
:::

Custo: O(V²) com vetor (ótimo para grafo denso) ou O(E log V) com heap.

## Kruskal

Ordena **todas** as arestas por peso e aceita cada uma que ligue dois grupos diferentes — com **union-find**
(tópico 20) essa pergunta é quase O(1). A floresta vai se juntando até virar uma árvore. Custo: O(E log E), dominado
pela ordenação.

:::visualizar kruskal
A tabela mostra as arestas em ordem de peso. As descartadas fechariam um ciclo.
```entrada
A-B:4 A-D:2 B-C:5 B-D:1 B-E:6 C-E:8 C-F:3 D-E:7 E-F:2
```
:::

```c
qsort(ar, m, sizeof(Aresta), por_peso);
for (int i = 0; i < m; i++) {
    int ra = acha(ar[i].a), rb = acha(ar[i].b);
    if (ra == rb) continue;            /* já ligados: formaria ciclo */
    pai[ra] = rb;
    total += ar[i].w;
}
```

:::quiz
Num grafo conexo com todos os pesos **diferentes**, quantas árvores geradoras mínimas existem?
- [x] Exatamente uma
- [ ] Pode haver várias
- [ ] Uma para cada vértice inicial do Prim
---
Com pesos distintos, a aresta mais leve de cada corte é única, e a AGM também. Com empates, pode haver várias (mas
todas com o mesmo peso total).
:::

:::preveja
```c
#include <stdio.h>
#include <stdlib.h>

typedef struct { int a, b, w; } Aresta;

int pai[5];

int acha(int x) { return pai[x] == x ? x : (pai[x] = acha(pai[x])); }

int por_peso(const void *x, const void *y) { return ((const Aresta *)x)->w - ((const Aresta *)y)->w; }

int main(void) {
    Aresta ar[] = {{0, 1, 7}, {0, 2, 3}, {1, 2, 1}, {1, 3, 6}, {2, 3, 8}, {3, 4, 2}, {2, 4, 9}};
    int m = 7, total = 0, aceitas = 0;
    for (int i = 0; i < 5; i++) pai[i] = i;
    qsort(ar, m, sizeof(Aresta), por_peso);
    for (int i = 0; i < m; i++) {
        int ra = acha(ar[i].a), rb = acha(ar[i].b);
        if (ra == rb) continue;
        pai[ra] = rb;
        total += ar[i].w;
        aceitas++;
    }
    printf("%d %d\n", total, aceitas);
    return 0;
}
```
```saida
12 4
```
:::

:::erro-comum Confundir com caminho mínimo
A AGM minimiza a **soma de todas** as arestas escolhidas, não a distância entre dois vértices. O caminho de A a F
dentro da AGM pode ser bem mais longo que o caminho mínimo de Dijkstra.
:::

:::erro-comum Esquecer que o grafo pode ser desconexo
Se o Kruskal termina com menos de `V − 1` arestas aceitas, não existe árvore geradora: o resultado é uma floresta
(uma árvore por componente).
:::

:::nota Gargalo mínimo
A AGM também minimiza a **maior** aresta usada: se você precisa ligar tudo com cabos e só se importa com o pior
trecho, a resposta é a maior aresta da AGM.
:::

:::comparacao Python e C#
Python: `sorted(arestas, key=lambda e: e[2])` e um union-find com lista. C#: `Array.Sort` com um comparador de
tuplas `(a, b, w)`; cuidado para comparar com `CompareTo` em vez de subtrair pesos grandes.
:::
