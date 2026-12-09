Uma **árvore binária** é vazia ou é um nó com um valor e duas subárvores binárias, a **esquerda** e a **direita**.
Vocabulário:

- **raiz**: o nó de cima; **folha**: nó sem filhos; **pai**, **filho**, **irmão**, **ancestral**, **descendente**;
- **altura**: número de nós no caminho mais longo da raiz até uma folha (aqui, a árvore com só a raiz tem altura 1;
  alguns livros contam arestas e dão 0);
- **nível** (ou profundidade) de um nó: distância até a raiz.

Uma árvore binária de altura `h` tem no máximo `2ʰ − 1` nós; com `n` nós, a altura vai de ≈ log₂ n (árvore
**cheia**) até `n` (uma "lista").

```c
typedef struct No {
    int valor;
    struct No *esq, *dir;
} No;
```

## Percursos

Quase todo algoritmo em árvore é um percurso recursivo: faça algo no nó e chame para os filhos. A ordem muda o
resultado:

| percurso | ordem | uso típico |
|---|---|---|
| pré-ordem | nó, esquerda, direita | copiar a árvore, imprimir a estrutura |
| em ordem | esquerda, nó, direita | árvore de busca: as chaves saem **ordenadas** |
| pós-ordem | esquerda, direita, nó | liberar a memória, avaliar expressões |
| em nível | nível 0, nível 1, … (fila) | menor distância, desenhar por andares |

:::visualizar percursos
Troque o percurso. Nos três recursivos aparece a pilha de chamadas; no percurso em nível, a fila.
```entrada
50 30 70 20 40 60 80 35
em ordem
```
:::

```c
void em_ordem(No *no) {
    if (no == NULL) return;
    em_ordem(no->esq);
    printf("%d ", no->valor);
    em_ordem(no->dir);
}
```

:::quiz
A pré-ordem de uma árvore é `A B D E C F` e a em ordem é `D B E A F C`. Qual é a pós-ordem?
- [ ] D B E F C A
- [x] D E B F C A
- [ ] E D B C F A
---
A raiz é A (primeira da pré-ordem). Na em ordem, `D B E` fica à esquerda e `F C` à direita. Repetindo: a subárvore
esquerda tem raiz B com filhos D e E; a direita tem raiz C com filho esquerdo F. Pós-ordem: D E B F C A.
:::

:::preveja
```c
#include <stdio.h>
#include <stdlib.h>

typedef struct No { int v; struct No *esq, *dir; } No;

No *no(int v, No *e, No *d) {
    No *n = malloc(sizeof(No));
    n->v = v; n->esq = e; n->dir = d;
    return n;
}

int altura(No *n) {
    if (!n) return 0;
    int a = altura(n->esq), b = altura(n->dir);
    return 1 + (a > b ? a : b);
}

int folhas(No *n) {
    if (!n) return 0;
    if (!n->esq && !n->dir) return 1;
    return folhas(n->esq) + folhas(n->dir);
}

int main(void) {
    No *r = no(1, no(2, no(4, NULL, NULL), NULL), no(3, no(5, NULL, no(6, NULL, NULL)), NULL));
    printf("%d %d\n", altura(r), folhas(r));
    return 0;
}
```
```saida
4 2
```
:::

## Árvore em vetor

Uma árvore **completa** (todos os níveis cheios, menos talvez o último, preenchido da esquerda para a direita) cabe
num vetor sem ponteiros: os filhos de `i` estão em `2i + 1` e `2i + 2`, e o pai em `(i − 1) / 2`. É assim que o
heap (tópico 19) é guardado.

:::erro-comum Percurso em nível com recursão
A recursão desce até o fundo antes de visitar o vizinho: dá pré, em ou pós-ordem, nunca "por andares". O percurso em
nível precisa de uma **fila**: tira um nó, visita, enfileira os filhos.
:::

:::erro-comum Liberar antes de visitar os filhos
`free(no); liberar(no->esq);` lê memória já liberada. Libere em **pós-ordem**: primeiro os filhos, depois o nó.
:::

:::comparacao Python e C#
Python: uma classe com `self.esq` e `self.dir` (`None` para vazio); recursão até ~1000 níveis. C#: uma `class No`
com `No? Esq, Dir`; `Queue<No>` para o percurso em nível.
:::
