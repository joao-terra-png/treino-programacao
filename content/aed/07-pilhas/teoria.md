A **pilha** é uma sequência em que se insere e remove **só numa ponta**, o topo: o último a entrar é o primeiro a
sair (**LIFO**, *last in, first out*). Pense numa pilha de pratos.

| Operação | Faz | Custo |
|---|---|---|
| `empilha(x)` (*push*) | põe `x` no topo | O(1) |
| `desempilha()` (*pop*) | tira e devolve o topo | O(1) |
| `topo()` (*peek*) | devolve o topo sem tirar | O(1) |
| `vazia()` | a pilha está vazia? | O(1) |

## Implementações

Em **vetor**: o topo é a última posição usada (`v[n − 1]`); empilhar é `v[n++] = x`. Simples e rápido; o
tamanho máximo é fixo (ou use o vetor dinâmico).

Em **lista ligada**: o topo é o primeiro nó; empilhar é inserir no início. Não tem limite, mas gasta um ponteiro
por elemento e um `malloc` por operação.

:::executar
```c
#include <stdio.h>

typedef struct { int dados[100]; int n; } Pilha;

void empilha(Pilha *p, int x) { p->dados[p->n++] = x; }
int desempilha(Pilha *p) { return p->dados[--p->n]; }
int vazia(const Pilha *p) { return p->n == 0; }

int main(void) {
    Pilha p = { .n = 0 };
    for (int i = 1; i <= 4; i++) empilha(&p, i);
    while (!vazia(&p)) printf("%d ", desempilha(&p));   /* sai na ordem inversa */
    printf("\n");
    return 0;
}
```
:::

:::visualizar inverter-com-pilha
O uso mais simples: tudo que entra sai ao contrário.
:::

## Parênteses balanceados

Cada abertura é empilhada; cada fechamento precisa combinar com o topo. No fim a pilha tem de estar vazia.

:::visualizar pilha-parenteses
Experimente `([)]` (o `)` encontra `[` no topo) e `((` (sobra coisa na pilha).
:::

## Notação polonesa reversa (pós-fixa)

Em `3 4 +` o operador vem **depois** dos operandos. Não precisa de parênteses nem de precedência: lê-se da
esquerda para a direita, empilhando números; cada operador desempilha dois, calcula e empilha o resultado. As
calculadoras HP e a máquina virtual do Java funcionam assim.

:::visualizar notacao-polonesa
`5 1 2 + 4 * + 3 -` é `5 + (1 + 2) * 4 − 3` = 14.
:::

:::quiz
Qual é o valor de `2 3 4 * + 5 -`?
- [ ] 15
- [x] 9
- [ ] 1
---
`3 4 *` = 12; `2 12 +` = 14; `14 5 -` = 9.
:::

:::quiz
Empilhamos 1, 2, 3, desempilhamos uma vez, empilhamos 4 e 5 e desempilhamos duas vezes. O que sobra (da base ao
topo)?
- [x] 1 2
- [ ] 1 4
- [ ] 3 4
- [ ] 1 2 3
---
`1 2 3` → pop (sai 3) → `1 2` → push 4, 5 → `1 2 4 5` → pop, pop → `1 2`.
:::

## A pilha que você já usa

Cada chamada de função empilha um **quadro** (parâmetros, variáveis locais, endereço de retorno) na **pilha de
execução**; o `return` desempilha. Por isso recursão infinita dá *stack overflow*, e por isso todo algoritmo
recursivo pode ser reescrito com um laço e uma pilha explícita.

:::visualizar mem-troca
O quadro de `troca` é empilhado em cima do de `main` e some no `return`.
:::

:::erro-comum Desempilhar de uma pilha vazia
`p->dados[--p->n]` com `n == 0` lê `dados[-1]`: fora do vetor. Toda operação de remover precisa de um teste de
vazia (ou de uma garantia de quem chama).
:::

:::comparacao Python e C#
Python: uma `list` com `append` e `pop()` é uma pilha. C#: `Stack<T>` com `Push`, `Pop`, `Peek` e `Count`.
:::
