Numa **árvore binária de busca** (ABB), para todo nó: as chaves da subárvore esquerda são **menores** e as da
direita são **maiores**. Consequência direta: o percurso em ordem lista as chaves em ordem crescente.

## Buscar e inserir

Compare com a raiz e desça para um lado só, como na busca binária. Para inserir, desça até achar o lugar vazio onde
a chave deveria estar.

```c
No *insere(No *no, int k) {
    if (no == NULL) return novo_no(k);
    if (k < no->chave) no->esq = insere(no->esq, k);
    else if (k > no->chave) no->dir = insere(no->dir, k);
    return no;                     /* chave repetida: não muda nada */
}
```

Custo: O(h), em que `h` é a altura. Com chaves em ordem aleatória, `h` fica perto de `2,99·log₂ n` em média; com
chaves **já ordenadas**, cada uma vai para a direita da anterior e a árvore vira uma lista: `h = n`.

:::visualizar abb
Insira chaves em ordem crescente (`10 20 30 40 50`) e depois embaralhadas: compare as alturas.
```entrada
50 30 70 20 40 60 80 35 45
45
buscar
```
:::

:::quiz
Em que ordem as chaves 1 a 7 devem ser inseridas para a ABB ficar com a **menor** altura possível?
- [ ] 1 2 3 4 5 6 7
- [x] 4 2 6 1 3 5 7
- [ ] 7 6 5 4 3 2 1
- [ ] 1 7 2 6 3 5 4
---
A mediana primeiro (4), depois as medianas de cada metade (2 e 6), depois o resto: uma árvore cheia de altura 3.
As outras ordens dão alturas 7, 7 e 7.
:::

## Remover

Três casos para o nó `z` com a chave:

1. **folha**: some;
2. **um filho**: o filho sobe para o lugar de `z`;
3. **dois filhos**: copie para `z` a chave do **sucessor** (o menor da subárvore direita: desça uma vez para a
   direita e depois sempre para a esquerda) e remova o sucessor, que tem no máximo um filho.

:::visualizar abb
Remova o 30 (dois filhos): o sucessor é o 35.
```entrada
50 30 70 20 40 60 80 35 45
30
remover
```
:::

:::preveja
```c
#include <stdio.h>
#include <stdlib.h>

typedef struct No { int k; struct No *esq, *dir; } No;

No *insere(No *n, int k) {
    if (!n) { n = calloc(1, sizeof(No)); n->k = k; return n; }
    if (k < n->k) n->esq = insere(n->esq, k);
    else n->dir = insere(n->dir, k);
    return n;
}

int profundidade(No *n, int k) {
    int d = 0;
    while (n->k != k) { n = k < n->k ? n->esq : n->dir; d++; }
    return d;
}

int main(void) {
    int v[] = {8, 3, 10, 1, 6, 14, 4, 7, 13};
    No *r = NULL;
    for (int i = 0; i < 9; i++) r = insere(r, v[i]);
    printf("%d %d\n", profundidade(r, 7), profundidade(r, 13));
    return 0;
}
```
```saida
3 3
```
:::

## O que mais a ordem permite

Mínimo e máximo (desça sempre para um lado), sucessor e antecessor, "quantas chaves entre a e b", k-ésima menor
(com o tamanho de cada subárvore guardado no nó)… Tudo em O(h). Uma tabela de dispersão é mais rápida para "está
ou não está", mas não sabe nada de ordem.

:::erro-comum Verificar só os filhos diretos
"`esq->chave < no->chave < dir->chave` em todo nó" **não** garante uma ABB: um neto pode violar a regra do avô
(um 60 na subárvore esquerda do 50, debaixo do 30). Verifique que o percurso em ordem é crescente, ou passe o
intervalo permitido `(mín, máx)` na recursão.
:::

:::nota E o pior caso?
O(h) só é bom se `h` for O(log n). As árvores **balanceadas** (tópico 18) fazem rotações para garantir isso, seja
qual for a ordem de inserção.
:::

:::comparacao Python e C#
C#: `SortedSet<T>` e `SortedDictionary<K, V>` são árvores rubro-negras (com `GetViewBetween`, `Min`, `Max`).
Python não tem árvore de busca na biblioteca padrão; para conjuntos ordenados usa-se `bisect` num vetor ordenado
ou o pacote `sortedcontainers`.
:::
