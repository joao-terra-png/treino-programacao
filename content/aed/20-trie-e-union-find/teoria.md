Duas estruturas especializadas que resolvem muito bem um tipo de pergunta cada.

## Trie (árvore de prefixos)

Uma **trie** guarda palavras letra a letra: cada aresta é uma letra, e palavras com o mesmo prefixo compartilham o
começo do caminho. Um nó marca se uma palavra **termina** ali.

- Inserir e buscar uma palavra de tamanho `L`: O(L), não importa quantas palavras há.
- "Quantas palavras começam com `cas`?": desça pelo prefixo e leia um contador guardado no nó.
- Autocompletar, corretor ortográfico, roteamento de IP (trie de bits).

:::visualizar trie
Os nós com contorno duplo são fins de palavra. Insira palavras com prefixos em comum e conte os nós.
```entrada
casa casco caso cama gato gata
```
:::

```c
typedef struct No {
    struct No *filho[26];
    int fim;               /* quantas palavras terminam aqui */
} No;

void insere(No *raiz, const char *p) {
    for (; *p; p++) {
        int c = *p - 'a';
        if (!raiz->filho[c]) raiz->filho[c] = calloc(1, sizeof(No));
        raiz = raiz->filho[c];
    }
    raiz->fim++;
}
```

:::quiz
Quantos nós (contando a raiz vazia) tem a trie com as palavras `ab`, `abc` e `b`?
- [ ] 3
- [x] 5
- [ ] 6
- [ ] 7
---
Raiz → a → b → c é um caminho de 3 nós além da raiz (`ab` e `abc` compartilham `a` e `b`), mais o nó `b` direto da
raiz: 1 + 3 + 1 = 5.
:::

## Union-find (conjuntos disjuntos)

Mantém uma partição de `0..n−1` em grupos, com duas operações:

- `acha(x)`: o **representante** do grupo de `x` (a raiz da árvore de `x`);
- `une(a, b)`: junta os grupos de `a` e `b` (uma raiz passa a apontar para a outra).

Só com o vetor `pai[]`, uma sequência ruim de uniões cria uma "lista" e `acha` fica O(n). Duas melhorias resolvem:

- **união por rank** (ou por tamanho): a árvore mais baixa fica embaixo da mais alta;
- **compressão de caminho**: depois de achar a raiz, todos no caminho passam a apontar direto para ela.

Com as duas, uma sequência de `m` operações custa O(m·α(n)), em que α (inversa de Ackermann) é ≤ 4 para qualquer
`n` deste universo: na prática, constante.

:::visualizar union-find
Acompanhe o vetor `pai[]` e a floresta. Repare nas setas que "encurtam" na compressão de caminho.
```entrada
0-1 2-3 4-5 1-3 5-6 3-6 7-8 8-0
```
:::

```c
int acha(int x) {
    if (pai[x] != x) pai[x] = acha(pai[x]);   /* compressão de caminho */
    return pai[x];
}

void une(int a, int b) {
    a = acha(a); b = acha(b);
    if (a == b) return;
    if (rank[a] < rank[b]) { int t = a; a = b; b = t; }
    pai[b] = a;
    if (rank[a] == rank[b]) rank[a]++;
}
```

:::preveja
```c
#include <stdio.h>

int pai[8];

int acha(int x) { return pai[x] == x ? x : (pai[x] = acha(pai[x])); }

int main(void) {
    for (int i = 0; i < 8; i++) pai[i] = i;
    int a[] = {0, 2, 4, 1, 6}, b[] = {1, 3, 5, 2, 7}, grupos = 8;
    for (int k = 0; k < 5; k++) {
        int x = acha(a[k]), y = acha(b[k]);
        if (x != y) { pai[x] = y; grupos--; }
    }
    printf("%d %d\n", grupos, acha(0) == acha(3));
    return 0;
}
```
```saida
3 1
```
:::

Usos: componentes conexos de um grafo que só ganha arestas, o algoritmo de **Kruskal** (tópico 24), detectar a
aresta que fecha um ciclo, agrupar pixels de uma imagem.

:::erro-comum Unir os elementos em vez das raízes
`pai[a] = b` sem antes achar as raízes desliga `a` do resto do grupo dele. Sempre `pai[acha(a)] = acha(b)`.
:::

:::nota Union-find não separa
Não há operação para desfazer uma união. Se o problema remove arestas, pense em processar as operações de trás para
frente (aí elas viram uniões).
:::

:::comparacao Python e C#
Nenhuma das duas bibliotecas tem trie ou union-find: são poucas linhas com um `dict`/`Dictionary` de filhos (trie)
e uma lista/vetor `pai` (union-find). Em Python, prefira o `acha` iterativo para não esbarrar no limite de recursão.
:::
