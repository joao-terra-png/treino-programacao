A **fila** insere numa ponta (o fim) e remove na outra (o início): o primeiro a chegar é o primeiro a sair
(**FIFO**). É a fila do banco, a fila de impressão, a fila de pacotes num roteador.

:::visualizar fila-de-atendimento
Um nome entra no fim; `-` atende quem está no início.
:::

## Fila em vetor: o problema do deslocamento

Se o início fica sempre em `v[0]`, cada remoção desloca todos os elementos: O(n). Se em vez disso o início
**anda** (`ini++`), o espaço do começo fica desperdiçado e a fila "escorre" para o fim do vetor.

## Fila circular

A solução: tratar o vetor como um anel. Guardamos `ini` (onde está o primeiro) e `tam` (quantos há); o fim é
`(ini + tam) % N`. Quando um índice passa de `N − 1`, volta para 0. Todas as operações ficam O(1), sem deslocar
nada.

:::visualizar fila-circular
Capacidade 5. Repare em `(ini + tam) % N` dando a volta: depois de algumas remoções, o fim da fila está **antes**
do início no vetor.
:::

:::executar
```c
#include <stdio.h>
#define N 4

int dados[N], ini = 0, tam = 0;

int enfileira(int x) {
    if (tam == N) return 0;               /* cheia */
    dados[(ini + tam) % N] = x;
    tam++;
    return 1;
}

int desenfileira(void) {                  /* supõe tam > 0 */
    int x = dados[ini];
    ini = (ini + 1) % N;
    tam--;
    return x;
}

int main(void) {
    for (int i = 1; i <= 3; i++) enfileira(i);
    printf("%d ", desenfileira());
    printf("%d\n", desenfileira());
    for (int i = 4; i <= 6; i++) enfileira(i);   /* 5 e 6 dão a volta no vetor */
    printf("ini = %d, tam = %d\n", ini, tam);
    while (tam > 0) printf("%d ", desenfileira());
    printf("\n");
    return 0;
}
```
:::

:::erro-comum Usar só `ini` e `fim`
Com dois índices, `ini == fim` tanto pode ser "vazia" quanto "cheia". Ou se guarda `tam`, ou se deixa sempre uma
posição vazia (cheia quando `(fim + 1) % N == ini`).
:::

:::quiz
Fila circular com `N = 5`, `ini = 3` e `tam = 4`. Em que posição entra o próximo elemento?
- [ ] 7
- [x] 2
- [ ] 4
- [ ] a fila está cheia
---
`(3 + 4) % 5 = 2`. Os elementos estão em 3, 4, 0 e 1.
:::

## Fila em lista ligada

Com ponteiros para o primeiro **e** para o último nó: enfileirar insere depois do último, desenfileirar remove o
primeiro — ambos O(1), sem limite de tamanho.

## Deque

O **deque** (*double-ended queue*) insere e remove nas **duas** pontas. Serve como pilha e como fila ao mesmo
tempo, e aparece em algoritmos como a janela deslizante. Implementa-se com um vetor circular (`ini` também anda
para trás: `(ini − 1 + N) % N`) ou com uma lista dupla.

:::visualizar deque
`ix` e `fx` inserem no início e no fim; `ri` e `rf` removem.
:::

:::quiz
Qual estrutura serve para percorrer um grafo **em largura** (primeiro os vizinhos próximos, depois os mais
distantes)?
- [ ] pilha
- [x] fila
- [ ] nenhuma: precisa de recursão
---
A fila processa na ordem de chegada: primeiro tudo a distância 1, depois a distância 2… (A pilha dá a busca em
profundidade.) Isso volta na parte de grafos.
:::

:::comparacao Python e C#
Python: `collections.deque` (`append`, `popleft`, `appendleft`, `pop`), todas O(1) — `list.pop(0)` é O(n), não use
como fila. C#: `Queue<T>` (`Enqueue`, `Dequeue`), implementada como vetor circular, e `LinkedList<T>` como deque.
:::
