Variáveis locais vivem na **pilha**: nascem quando a função começa e somem quando ela termina, e o tamanho
precisa ser conhecido na compilação. Quando o tamanho só aparece durante a execução, ou quando um dado
precisa **sobreviver** à função que o criou, pedimos memória ao **heap** (memória dinâmica) com as funções
de `<stdlib.h>`.

| Função | Faz |
|---|---|
| `malloc(bytes)` | reserva `bytes` bytes (com lixo dentro) e devolve o endereço, ou `NULL` se não houver memória |
| `calloc(n, tam)` | reserva `n * tam` bytes **zerados** |
| `realloc(p, bytes)` | muda o tamanho do bloco (pode mudar de lugar, copiando o conteúdo) |
| `free(p)` | devolve o bloco; `p` continua com o endereço antigo, mas ele não vale mais nada |

:::visualizar mem-malloc
Observe as três regiões: a pilha (`main`, com `n` e `v`), o heap (o bloco do `malloc`, depois o bloco maior do
`realloc`) e a seta de `v`. Depois do `free`, a seta fica **pendurada** (tracejada em vermelho) até
`v = NULL`.
:::

:::executar
```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    scanf("%d", &n);
    int *v = malloc(n * sizeof(int));   /* sizeof: nunca escreva 4 direto */
    if (v == NULL) {
        printf("sem memória\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        v[i] = i * i;                   /* usa como um vetor comum */
    for (int i = 0; i < n; i++)
        printf("%d ", v[i]);
    printf("\n");
    free(v);
    return 0;
}
```
```entrada
6
```
:::

## Devolvendo memória de uma função

Diferente de uma variável local, o bloco do `malloc` continua existindo depois que a função termina: dá para
devolver o ponteiro. Quem recebe passa a ser o **dono** e precisa liberar.

:::executar
```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *repete(const char *s, int vezes) {
    int t = (int)strlen(s);
    char *r = malloc(t * vezes + 1);
    if (!r) return NULL;
    r[0] = '\0';
    for (int i = 0; i < vezes; i++) strcat(r, s);
    return r;
}

int main(void) {
    char *x = repete("ba", 3);
    printf("%s\n", x);
    free(x);
    return 0;
}
```
:::

:::erro-comum Vazamento de memória
Perder o último ponteiro para um bloco sem chamar `free` (por exemplo, `v = malloc(...)` de novo) deixa o
bloco reservado até o programa acabar. Num programa que roda por dias (um servidor), vazamentos esgotam a
memória.
:::

:::erro-comum Usar depois do `free`
Depois de `free(v)`, ler ou escrever `v[0]` é **uso depois da liberação** (*use after free*): às vezes
funciona, às vezes devolve lixo, às vezes trava, e é uma das falhas de segurança mais comuns. Faça
`v = NULL;` logo depois do `free`. Também é erro chamar `free` duas vezes no mesmo bloco.
:::

:::erro-comum `realloc` direto no mesmo ponteiro
`v = realloc(v, novo);` perde o bloco antigo se o `realloc` falhar (ele devolve `NULL` e não libera nada).
O jeito seguro é guardar o retorno numa variável auxiliar e só trocar se não for `NULL`.
:::

:::preveja
```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = calloc(4, sizeof(int));
    a[1] = 7;
    int *b = a;          /* b e a apontam para o MESMO bloco */
    b[2] = 9;
    printf("%d %d %d %d\n", a[0], a[1], a[2], a[3]);
    free(a);             /* um bloco, um free */
    return 0;
}
```
```saida
0 7 9 0
```
:::

:::quiz
Qual expressão reserva espaço para um vetor de `n` valores `double`?
- [ ] `malloc(n)`
- [ ] `malloc(n * 4)`
- [x] `malloc(n * sizeof(double))`
- [ ] `malloc(sizeof(n))`
---
`malloc` recebe **bytes**: `n` elementos vezes o tamanho de cada um. `sizeof(double)` é 8 aqui, mas use
sempre `sizeof`.
:::

:::lacuna
Complete: vetor de `n` inteiros zerados, depois liberado.
```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 5;
    int *v = [[calloc]](n, sizeof(int));
    if (v == [[NULL]]) return 1;
    printf("%d\n", v[4]);
    [[free]](v);
    return 0;
}
```
```saida
0
```
:::

:::comparacao C# e Python
Em C# e Python, `new` (ou criar uma lista) também usa o heap, mas quem libera é o **coletor de lixo**
(*garbage collector*), que descobre sozinho os objetos que ninguém mais referencia. Em C você é o coletor.
:::
