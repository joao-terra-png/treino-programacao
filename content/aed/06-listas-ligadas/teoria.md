Na **lista ligada**, cada elemento fica num **nó** alocado separadamente, com o valor e o endereço do próximo.
Os nós podem estar em qualquer lugar da memória; a ordem é dada pelos ponteiros.

```c
typedef struct No {
    int valor;
    struct No *prox;
} No;
```

:::visualizar mem-lista
A lista na memória de verdade: cada nó é um bloco no heap, e só a variável `inicio` (na pilha) sabe onde a lista
começa.
:::

| Operação | Vetor | Lista ligada |
|---|---|---|
| acessar a posição `i` | O(1) | O(i): precisa andar |
| inserir/remover no início | O(n): desloca tudo | O(1) |
| inserir/remover depois de um nó conhecido | O(n) | O(1) |
| buscar um valor | O(n) | O(n) |
| memória extra | nenhuma (ou a folga da capacidade) | um ponteiro por nó |

## Lista simples

:::visualizar lista-simples
`+x` insere no início, `>x` insere no fim, `-x` remove, `?x` busca. Repare que inserir no fim precisa andar até
o último nó (O(n)), a não ser que se guarde também um ponteiro `fim`.
:::

:::executar
```c
#include <stdio.h>
#include <stdlib.h>

typedef struct No { int valor; struct No *prox; } No;

No *insere_inicio(No *ini, int x) {
    No *novo = malloc(sizeof(No));
    novo->valor = x;
    novo->prox = ini;
    return novo;          /* o novo nó é o novo início */
}

No *remove_valor(No *ini, int x) {
    No *ant = NULL, *p = ini;
    while (p != NULL && p->valor != x) { ant = p; p = p->prox; }
    if (p == NULL) return ini;             /* não achou */
    if (ant == NULL) ini = p->prox;        /* era o primeiro */
    else ant->prox = p->prox;
    free(p);
    return ini;
}

int main(void) {
    No *l = NULL;
    for (int i = 1; i <= 4; i++) l = insere_inicio(l, i * 10);
    l = remove_valor(l, 20);
    for (No *p = l; p != NULL; p = p->prox) printf("%d ", p->valor);
    printf("\n");
    while (l) { No *t = l; l = l->prox; free(t); }
    return 0;
}
```
:::

:::erro-comum Perder o resto da lista
Para remover ou inserir no meio, mude `ant->prox` **antes** de liberar ou sobrescrever qualquer coisa. Um
`free(p)` seguido de `p = p->prox` lê memória já liberada.
:::

## Sentinela e lista dupla

O caso especial "e se for o primeiro?" aparece em toda operação. Um **nó sentinela** (cabeça falsa, sem valor
útil) elimina esse caso: a lista nunca está realmente vazia, e todo nó real tem um anterior.

Na **lista duplamente ligada**, cada nó tem também `ant`: dá para andar para trás e remover um nó conhecido em
O(1) sem procurar o anterior. Com sentinela **e circular** (o último aponta para a sentinela e vice-versa),
inserir e remover viram quatro atribuições sem nenhum `if`.

:::visualizar lista-dupla
Lista dupla circular com sentinela (`S`): repare que inserir no fim é tão barato quanto no início.
:::

## Lista circular

O último nó aponta de volta para o primeiro. Serve para rodízios: escalonamento de processos, jogadores de uma
partida, e o clássico **problema de Josephus**.

:::visualizar lista-circular
`n` pessoas em roda; a cada `k` contadas, uma sai. A lista circular torna "a próxima depois da última" natural.
:::

:::quiz
Numa lista **simples** com ponteiros `inicio` e `fim`, qual operação **não** é O(1)?
- [ ] inserir no início
- [ ] inserir no fim
- [x] remover o último
- [ ] remover o primeiro
---
Para remover o último é preciso o **penúltimo** (para fazer `penultimo->prox = NULL`), e achá-lo exige andar a
lista: O(n). Na lista dupla, `fim->ant` resolve em O(1).
:::

:::quiz
Qual expressão percorre corretamente uma lista circular **simples** a partir de `ini` (não vazia), visitando cada
nó uma vez?
- [ ] `for (p = ini; p != NULL; p = p->prox)`
- [x] `p = ini; do { visita(p); p = p->prox; } while (p != ini);`
- [ ] `for (p = ini->prox; p != ini->prox; p = p->prox)`
---
Na circular não há `NULL`: o laço para ao voltar ao início. O `do-while` garante a visita ao primeiro.
:::

:::comparacao Python e C#
Python não tem lista ligada pronta (`collections.deque` é uma lista de blocos). C# tem `LinkedList<T>`, dupla,
com `AddFirst`, `AddAfter(nó, x)` e `Remove(nó)` em O(1).
:::
