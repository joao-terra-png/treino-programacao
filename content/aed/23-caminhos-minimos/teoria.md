Num grafo **ponderado**, o caminho mínimo de `s` a `v` é o de menor **soma de pesos** (não de arestas). Sem pesos,
a BFS resolve; com pesos, precisamos de outros algoritmos. Todos se apoiam na **relaxação** de uma aresta `u → v`
de peso `w`:

```c
if (dist[u] + w < dist[v]) {
    dist[v] = dist[u] + w;     /* achei um caminho melhor até v, passando por u */
    ant[v] = u;                /* para reconstruir o caminho depois */
}
```

## Dijkstra

Funciona com pesos **não negativos**. Repete: escolha o vértice ainda não finalizado com a menor `dist`,
**finalize-o** (essa distância não melhora mais) e relaxe as arestas que saem dele.

Por que a distância do escolhido é final? Qualquer outro caminho até ele sairia do conjunto de finalizados por algum
vértice com `dist` maior ou igual — e, com pesos ≥ 0, só pode ficar mais caro.

:::visualizar dijkstra
Os números em cima dos vértices são as distâncias provisórias; verdes são os finalizados. Edite o grafo (o campo
"Peso da nova aresta" vale para a próxima aresta que você criar).
```entrada
A-B:4 A-D:2 B-C:5 B-D:1 B-E:6 C-E:8 C-F:3 D-E:7 E-F:2
```
:::

Custo: escolhendo o menor com um laço, O(V²) — bom para grafos densos. Com um **heap**, O((V + E) log V): em vez de
"diminuir a chave", insira o par (nova distância, vértice) de novo e ignore, ao tirar, os vértices já finalizados.

:::quiz
Por que Dijkstra pode errar com uma aresta de peso negativo?
- [ ] Porque entra em laço infinito
- [x] Porque um vértice finalizado ainda poderia melhorar por um caminho que passa pela aresta negativa
- [ ] Porque o heap não aceita números negativos
- [ ] Não erra: pesos negativos são permitidos
---
Com A → B (2), A → C (5) e C → B (−4), Dijkstra finaliza B com 2, mas A → C → B custa 1. O argumento "qualquer
outro caminho fica mais caro" depende de pesos ≥ 0.
:::

## Bellman-Ford

Aceita pesos **negativos**. Faça `V − 1` rodadas relaxando **todas** as arestas. Um caminho mínimo tem no máximo
`V − 1` arestas, e depois da rodada `k` estão certas todas as distâncias de caminhos com até `k` arestas.

Se uma **V-ésima** rodada ainda melhorar algo, há um **ciclo de peso negativo** alcançável: dando voltas nele, o
custo cai sem limite e "caminho mínimo" deixa de existir. Custo: O(V·E).

:::visualizar bellman-ford
O grafo é dirigido (`B-E:-4` é a aresta B → E). Mude a última aresta para criar um ciclo negativo e veja o aviso.
```entrada
A-B:6 A-D:7 B-C:5 B-D:8 B-E:-4 C-B:-2 D-C:-3 D-E:9 E-A:2 E-C:7
```
:::

:::preveja
```c
#include <stdio.h>

int main(void) {
    int a[] = {0, 0, 1, 2}, b[] = {1, 2, 3, 1}, w[] = {4, 1, 2, 2};
    int dist[4] = {0, 1000, 1000, 1000}, rodadas = 0, mudou = 1;
    while (mudou) {
        mudou = 0;
        for (int k = 0; k < 4; k++)
            if (dist[a[k]] + w[k] < dist[b[k]]) { dist[b[k]] = dist[a[k]] + w[k]; mudou = 1; }
        rodadas++;
    }
    printf("%d %d %d %d em %d rodadas\n", dist[0], dist[1], dist[2], dist[3], rodadas);
    return 0;
}
```
```saida
0 3 1 5 em 3 rodadas
```
:::

## Floyd-Warshall

Todas as distâncias entre **todos os pares**, numa matriz: para cada vértice intermediário `k`, tente melhorar
`d[i][j]` passando por `k`. Três laços, O(V³), com `k` no laço **de fora**. Aceita pesos negativos (sem ciclos
negativos: aparecem como `d[i][i] < 0`).

```c
for (int k = 0; k < n; k++)
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
```

:::erro-comum "Infinito" que estoura
Com `INF = INT_MAX`, `dist[u] + w` dá overflow e vira negativo. Use um infinito com folga (como 10⁹ quando cabe, ou
`long long`) e só relaxe a partir de vértices alcançados.
:::

:::nota Qual usar?
Pesos todos iguais: BFS, O(V + E). Pesos ≥ 0: Dijkstra com heap. Pesos negativos: Bellman-Ford. Todos os pares
com V pequeno (até ~400): Floyd-Warshall. DAG: relaxe na ordem topológica, O(V + E), aceitando negativos.
:::

:::comparacao Python e C#
Python: Dijkstra com `heapq` e tuplas `(dist, vértice)`. C#: `PriorityQueue<int, long>`; como ele não tem "diminuir
chave", use a mesma estratégia de inserir de novo e pular os finalizados.
:::
