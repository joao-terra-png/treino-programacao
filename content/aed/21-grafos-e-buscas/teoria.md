Um **grafo** `G = (V, E)` é um conjunto de **vértices** ligados por **arestas**. Ele modela mapas (cidades e
estradas), redes (computadores e cabos), dependências (tarefas e pré-requisitos), redes sociais…

- **não dirigido**: a aresta A–B vale nos dois sentidos; **dirigido**: A → B não implica B → A;
- **ponderado**: cada aresta tem um peso (distância, custo, tempo);
- **grau** de um vértice: quantas arestas tocam nele (no dirigido, grau de entrada e de saída). A soma dos graus é
  `2|E|`;
- **caminho**, **ciclo**, **conexo** (dá para ir de qualquer vértice a qualquer outro).

## Representações

| | matriz de adjacência | listas de adjacência |
|---|---|---|
| memória | Θ(V²) | Θ(V + E) |
| "A e B são vizinhos?" | O(1) | O(grau de A) |
| percorrer os vizinhos de A | Θ(V) | Θ(grau de A) |
| bom para | grafos densos, Floyd-Warshall | quase tudo (grafos reais são esparsos) |

:::visualizar representacoes-grafo
Desenhe seu próprio grafo: clique no fundo para criar um vértice, clique em dois vértices para ligá-los, clique numa
aresta para apagá-la. A matriz e as listas acompanham.
:::

## Busca em largura (BFS)

A BFS visita por **camadas**: primeiro os vizinhos da origem, depois os vizinhos deles, e assim por diante, usando
uma **fila**. Num grafo sem pesos, a primeira vez que um vértice é descoberto é pelo **caminho mais curto** (em
número de arestas). Custo: O(V + E) com listas.

:::visualizar bfs
Mude o grafo e veja a ordem de visita e a fila. Os números em cima dos vértices são as distâncias até A.
```entrada
A-B A-D B-C B-E C-F D-E E-F G
```
:::

```c
dist[s] = 0;                    /* os outros começam com −1 */
fila[fim++] = s;
while (ini < fim) {
    int u = fila[ini++];
    for (cada vizinho v de u)
        if (dist[v] == -1) {     /* marque ao ENFILEIRAR */
            dist[v] = dist[u] + 1;
            fila[fim++] = v;
        }
}
```

:::erro-comum Marcar ao tirar da fila
Se `visitado[v]` só é marcado quando `v` sai da fila, o mesmo vértice pode entrar várias vezes (por vizinhos
diferentes): a fila cresce até O(E) e, em grades, o programa fica muito mais lento. Marque ao enfileirar.
:::

## Busca em profundidade (DFS)

A DFS vai o mais fundo possível antes de voltar — com recursão (ou uma pilha). Os tempos de **descoberta** e
**término** de cada vértice organizam o grafo: servem para achar ciclos, a ordenação topológica (tópico 22), pontes
e componentes fortemente conexos. Também é O(V + E).

:::visualizar dfs
Os números `d/f` são o tempo de descoberta e o de término. Compare a ordem com a da BFS no mesmo grafo.
```entrada
A-B A-D B-C B-E C-F D-E E-F G
```
:::

:::quiz
No grafo `A-B A-C B-D C-D D-E`, vizinhos em ordem alfabética, qual é a ordem da BFS e da DFS (recursiva) a partir de A?
- [x] BFS: A B C D E; DFS: A B D C E
- [ ] BFS: A B D C E; DFS: A B C D E
- [ ] BFS: A B C D E; DFS: A B C D E
- [ ] BFS: A C B D E; DFS: A B D E C
---
BFS: A, depois B e C (vizinhos de A), depois D, depois E. DFS: A → B → D → C (vizinho de D ainda não visto); C não
tem mais nada, volta a D → E.
:::

:::preveja
```c
#include <stdio.h>

int main(void) {
    /* grade 3 × 4: '#' é parede; BFS de (0,0) até (2,3) */
    const char *g[] = {"..#.", ".#..", "...."};
    int dist[3][4], fila[12][2], ini = 0, fim = 0;
    int di[] = {1, -1, 0, 0}, dj[] = {0, 0, 1, -1};
    for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) dist[i][j] = -1;
    dist[0][0] = 0;
    fila[fim][0] = 0; fila[fim][1] = 0; fim++;
    while (ini < fim) {
        int i = fila[ini][0], j = fila[ini][1];
        ini++;
        for (int d = 0; d < 4; d++) {
            int x = i + di[d], y = j + dj[d];
            if (x < 0 || x >= 3 || y < 0 || y >= 4 || g[x][y] == '#' || dist[x][y] != -1) continue;
            dist[x][y] = dist[i][j] + 1;
            fila[fim][0] = x; fila[fim][1] = y; fim++;
        }
    }
    printf("%d %d\n", dist[2][3], dist[0][3]);
    return 0;
}
```
```saida
5 7
```
:::

:::nota Grafos implícitos
Muitas vezes o grafo não está escrito: as casas de um labirinto, os estados de um quebra-cabeça, as palavras que
diferem por uma letra. Os vizinhos são calculados na hora — a BFS é a mesma.
:::

:::comparacao Python e C#
Python: listas de adjacência como `list` de `list` e a fila com `collections.deque` (`popleft` é O(1); `list.pop(0)`
é O(n)!). C#: `List<int>[]` e `Queue<int>`. Para DFS em grafos grandes, use uma pilha explícita: a recursão pode
estourar.
:::
