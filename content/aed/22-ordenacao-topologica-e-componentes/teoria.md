## Ordenação topológica

Num grafo **dirigido acíclico** (DAG), uma ordem topológica põe cada vértice antes de todos aqueles para onde ele
aponta: as disciplinas antes das que dependem delas, as tarefas de um projeto, a ordem de compilação dos módulos.
Só existe se **não houver ciclo** (num ciclo, cada um teria de vir antes do outro).

### Algoritmo de Kahn

1. Calcule o **grau de entrada** de cada vértice.
2. Ponha numa fila todos com grau de entrada 0 (não dependem de ninguém).
3. Tire um da fila, ponha na ordem e "apague" as arestas que saem dele: quem ficar com grau 0 entra na fila.
4. Se no fim a ordem não tiver todos os vértices, os que sobraram estão em ciclos (ou dependem de um).

:::visualizar topologica
Acompanhe os graus de entrada (em cima dos vértices) e a fila. Ponha uma aresta de volta (por exemplo `G-A`) e veja
o algoritmo parar no meio.
```entrada
A-C B-C B-D C-E D-E D-F E-G F-G
```
:::

:::quiz
Quantas ordens topológicas diferentes tem o DAG com arestas A → C, B → C e C → D?
- [ ] 1
- [x] 2
- [ ] 3
- [ ] 4
---
A e B precisam vir antes de C, em qualquer ordem entre si; C antes de D. Então: A B C D ou B A C D.
:::

### Pela DFS

Outra forma: rode a DFS e liste os vértices em ordem **decrescente de término** (quem termina por último vem
primeiro). Ao terminar `u`, tudo o que `u` alcança já terminou.

:::preveja
```c
#include <stdio.h>

int adj[6][6], n = 6, grau[6], fila[6];

int main(void) {
    int a[] = {5, 5, 4, 4, 2, 3}, b[] = {2, 0, 0, 1, 3, 1};
    for (int k = 0; k < 6; k++) { adj[a[k]][b[k]] = 1; grau[b[k]]++; }
    int ini = 0, fim = 0;
    for (int v = 0; v < n; v++) if (grau[v] == 0) fila[fim++] = v;
    while (ini < fim) {
        int u = fila[ini++];
        printf("%d ", u);
        for (int v = 0; v < n; v++)
            if (adj[u][v] && --grau[v] == 0) fila[fim++] = v;
    }
    printf("\n");
    return 0;
}
```
```saida
4 5 0 2 3 1
```
:::

## Componentes conexos

Num grafo **não dirigido**, um componente conexo é um grupo máximo de vértices que se alcançam. Para achar todos:
percorra os vértices; cada um ainda sem componente começa um novo, e uma BFS (ou DFS) a partir dele marca tudo o
que alcança com o mesmo número. O(V + E) no total — cada vértice e aresta é visto uma vez.

:::visualizar componentes
O vetor `comp` mostra o número do componente de cada vértice (0 = ainda sem). Crie arestas ligando componentes e
veja o número de componentes cair.
```entrada
A-B A-D B-D C-F E-G E-H G-H
```
:::

Alternativa com **union-find** (tópico 20): una as pontas de cada aresta; o número de componentes é o número de
raízes. Melhor quando as arestas chegam aos poucos.

:::erro-comum Ciclo em grafo dirigido com "visitado"
Num grafo dirigido, encontrar um vértice já visitado não prova um ciclo: A → B, A → C, C → B visita B duas vezes sem
ciclo. Na DFS, ciclo é chegar a um vértice **ainda na pilha** (descoberto e não terminado). O Kahn evita essa
confusão: sobrou vértice, há ciclo.
:::

:::nota Componentes fortemente conexos
Em grafos dirigidos, "fortemente conexo" exige caminho de A para B **e** de B para A. Os algoritmos de Kosaraju e
Tarjan acham esses grupos em O(V + E) com duas DFS (ou uma, com mais contas) — ficam para a disciplina de grafos.
:::

:::comparacao Python e C#
Python 3.9+: `graphlib.TopologicalSorter` faz a ordenação topológica (e acusa `CycleError`). C#: não há na
biblioteca; o Kahn com `Queue<int>` e um vetor de graus cabe em 15 linhas.
:::
