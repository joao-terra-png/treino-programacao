Uma árvore de busca só é rápida se for baixa. As árvores **balanceadas** mantêm a altura em O(log n) a cada
inserção e remoção, consertando a forma com **rotações** — operações locais que mudam ponteiros sem estragar a
ordem das chaves.

## Rotações

Na rotação à direita no nó `x`, o filho esquerdo `y` sobe, `x` vira filho direito de `y`, e a subárvore direita
de `y` (chaves entre `y` e `x`) passa a ser a esquerda de `x`. São três ponteiros; o percurso em ordem não muda.

```c
No *rot_dir(No *x) {
    No *y = x->esq;
    x->esq = y->dir;
    y->dir = x;
    return y;          /* quem chamou põe y no lugar de x */
}
```

## AVL

Em todo nó, as alturas das subárvores diferem em no máximo 1. O **fator de balanceamento** é
`fb = h(esq) − h(dir)`. Depois de inserir, subimos pelo caminho atualizando alturas; no primeiro nó com `|fb| = 2`:

| caso | situação | conserto |
|---|---|---|
| LL | entrou na esquerda do filho esquerdo | rotação à direita no nó |
| RR | entrou na direita do filho direito | rotação à esquerda no nó |
| LR | entrou na direita do filho esquerdo | à esquerda no filho, depois à direita no nó |
| RL | entrou na esquerda do filho direito | à direita no filho, depois à esquerda no nó |

:::visualizar avl
Insira em ordem crescente: numa ABB comum daria uma lista; aqui as rotações mantêm a árvore baixa. Acompanhe o
`fb` em cima de cada nó.
```entrada
10 20 30 40 50 25
```
:::

A AVL mais "magra" de altura `h` tem `N(h) = N(h − 1) + N(h − 2) + 1` nós — parente do Fibonacci — e por isso a
altura de uma AVL com `n` nós é no máximo ≈ 1,44·log₂ n.

:::quiz
Numa AVL vazia inserimos 30, 10 e 20. Que rotação acontece e quem vira a raiz?
- [ ] simples à direita; raiz 10
- [x] dupla (esquerda no 10, direita no 30); raiz 20
- [ ] simples à esquerda; raiz 20
- [ ] nenhuma; raiz 30
---
O 20 entra à direita do 10, que é filho esquerdo do 30: caso LR. Gira o 10 à esquerda (o 20 sobe) e o 30 à
direita: 20 na raiz, 10 e 30 como filhos.
:::

## Rubro-negra

Cada nó é **vermelho** ou **preto**, com as regras: a raiz é preta; um nó vermelho não tem filho vermelho; todo
caminho de um nó até os nulos abaixo dele tem o mesmo número de pretos. Daí sai `h ≤ 2·log₂(n + 1)`. É menos rígida
que a AVL (menos rotações por inserção) e é a árvore das bibliotecas (`SortedDictionary` do C#, `TreeMap` do Java,
`std::map` do C++).

Inserir: o nó novo entra **vermelho**. Se o pai também é vermelho:

1. tio vermelho → **recolore** pai e tio de preto, avô de vermelho, e continua do avô;
2. tio preto e o nó é um "joelho" → rotação no pai, vira o caso 3;
3. tio preto e em linha → rotação no avô e troca as cores de pai e avô. Pronto.

:::visualizar rubro-negra
Acompanhe as cores. Em cada passo, a explicação diz qual caso aconteceu.
```entrada
10 20 30 15 25 5 1
```
:::

## Árvore B

Para dados em **disco**, cada acesso a um nó é caro: compensa ter nós com **muitas** chaves e uma árvore bem baixa.
Numa árvore B de grau mínimo `t`, todo nó (menos a raiz) tem de `t − 1` a `2t − 1` chaves e todas as folhas estão
na mesma profundidade. Com `t` = 100 e um bilhão de chaves, a altura é 4 ou 5. Bancos de dados e sistemas de
arquivos usam variantes (B+).

Inserir: desça até a folha; um nó **cheio** no caminho é dividido antes de entrar nele (a chave do meio sobe para
o pai). A árvore cresce pela **raiz**, não pelas folhas — por isso as folhas ficam todas no mesmo nível.

:::visualizar b-tree
Com `t` = 2 (2-3-4), cada nó tem de 1 a 3 chaves. Veja as divisões.
```entrada
10 20 30 40 50 60 70 80 90 25
```
:::

:::preveja
Altura máxima de uma AVL com 20 nós (contando nós):
```c
#include <stdio.h>

int main(void) {
    int a = 1, b = 2, h = 1;        /* N(1) = 1, N(2) = 2 */
    while (b <= 20) {
        int c = a + b + 1;
        a = b;
        b = c;
        h++;
    }
    printf("%d\n", h);
    return 0;
}
```
```saida
6
```
:::

:::erro-comum Esquecer de atualizar as alturas
Depois de uma rotação, `x` e `y` mudaram de altura: atualize **primeiro o de baixo** (`x`) e depois o de cima
(`y`). Na ordem contrária, `y` usa a altura velha de `x`.
:::

:::nota Qual usar?
AVL: buscas um pouco mais rápidas (mais baixa). Rubro-negra: inserções e remoções com menos rotações. Árvore B:
quando cada nó lido custa um acesso ao disco. Na prática, use a da biblioteca.
:::

:::comparacao Python e C#
C#: `SortedSet` e `SortedDictionary` são rubro-negras. Python não tem árvore balanceada embutida; `sortedcontainers`
usa listas ordenadas em blocos, com custos parecidos na prática.
:::
