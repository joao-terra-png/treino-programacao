Um **tipo abstrato de dados (TAD)** é definido pelo que se pode **fazer** com ele (as operações e o que cada
uma garante), não pelo jeito de guardar os dados. Quem usa uma pilha só precisa de `empilha`, `desempilha` e
`vazia`; se por dentro há um vetor ou uma lista ligada é problema da implementação.

Em C, um TAD é um módulo: o `.h` com o tipo e os protótipos (a interface), o `.c` com o código.

```c
/* vetor.h — interface do TAD vetor dinâmico */
typedef struct {
    int *dados;
    int tam;     /* quantos elementos há */
    int cap;     /* quantos cabem no bloco alocado */
} Vetor;

void vetor_inicia(Vetor *v);
void vetor_insere(Vetor *v, int x);   /* acrescenta no fim */
int  vetor_obtem(const Vetor *v, int i);
void vetor_libera(Vetor *v);
```

## Vetor dinâmico

Um vetor de C tem tamanho fixo. O **vetor dinâmico** (o `list` do Python, o `List<T>` do C#, o `vector` do C++)
cresce sozinho: quando enche, aloca um bloco maior, copia tudo e libera o antigo.

:::executar
```c
#include <stdio.h>
#include <stdlib.h>

typedef struct { int *dados; int tam, cap; } Vetor;

void vetor_inicia(Vetor *v) { v->dados = malloc(sizeof(int)); v->tam = 0; v->cap = 1; }

void vetor_insere(Vetor *v, int x) {
    if (v->tam == v->cap) {                  /* cheio: dobra */
        v->cap *= 2;
        v->dados = realloc(v->dados, v->cap * sizeof(int));
        printf("cresceu para %d\n", v->cap);
    }
    v->dados[v->tam++] = x;
}

int main(void) {
    Vetor v;
    vetor_inicia(&v);
    for (int i = 1; i <= 10; i++) vetor_insere(&v, i * i);
    printf("tam = %d, cap = %d, ultimo = %d\n", v.tam, v.cap, v.dados[v.tam - 1]);
    free(v.dados);
    return 0;
}
```
:::

## Análise amortizada

Uma inserção que faz o vetor crescer copia todos os elementos: custa O(n). Então inserir é O(n)? No pior caso de
**uma** operação, sim. Mas olhe a **sequência**: com a capacidade dobrando, as cópias de `n` inserções somam
`1 + 2 + 4 + … + n/2 + n < 2n`. Dividindo por `n`: menos de 2 cópias por inserção — custo **amortizado O(1)**.

:::visualizar vetor-dinamico
As barras são o custo de cada inserção (1 + as cópias) e a linha é o custo médio até ali. Os picos ficam cada
vez mais raros, e a média não passa de 3.
```entrada
40
```
:::

:::quiz
E se o vetor crescesse **de 10 em 10** em vez de dobrar? O custo total de `n` inserções seria:
- [ ] Θ(n)
- [ ] Θ(n log n)
- [x] Θ(n²)
---
As cópias seriam `10 + 20 + 30 + … + n ≈ n²/20`. Por inserção, Θ(n). O que dá o amortizado O(1) é crescer
**proporcionalmente** (multiplicar a capacidade), não somar uma constante.
:::

:::nota Por que "amortizado" não é "médio"
O custo médio (caso médio) depende de uma distribuição de entradas. O amortizado é uma **garantia**: para
**qualquer** sequência de `n` operações, o total é no máximo `c·n`. Nenhuma sorte envolvida.
:::

## E para remover?

Encolher pela metade quando o vetor fica **meio** cheio parece natural, mas é uma armadilha: com `tam` na
fronteira, alternar inserir e remover faz uma realocação a cada operação. A solução é encolher só quando a
ocupação cai para **um quarto**.

:::erro-comum Guardar ponteiros para dentro do vetor
Depois de um `realloc`, o bloco pode mudar de endereço: ponteiros antigos para `v->dados[i]` ficam pendurados.
O mesmo acontece em C++ com iteradores de `vector` e é a razão de o C# proibir mudar uma `List` dentro de um
`foreach`.
:::

:::comparacao Python e C#
`list.append` no Python e `List<T>.Add` no C# usam exatamente essa ideia (o C# dobra; o Python cresce ≈ 12,5%,
também proporcional). Em C# dá para ver: `lista.Capacity`.
:::
