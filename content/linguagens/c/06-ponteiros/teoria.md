Um **ponteiro** é uma variável que guarda um **endereço** de memória. Dois operadores fazem todo o trabalho:

- `&x` — o endereço de `x`;
- `*p` — a variável que está no endereço guardado em `p` (*desreferenciar*).

:::executar
```c
#include <stdio.h>

int main(void) {
    int x = 10;
    int *p = &x;            /* p aponta para x */
    printf("x = %d, *p = %d\n", x, *p);
    *p = 42;                /* muda x através de p */
    printf("x = %d\n", x);
    printf("p e &x são o mesmo endereço? %d\n", p == &x);
    return 0;
}
```
:::

O `*` aparece em dois papéis: na **declaração** (`int *p;` = "p é ponteiro para int") e numa **expressão**
(`*p = 42;` = "o lugar para onde p aponta").

## NULL

`NULL` é o "ponteiro para lugar nenhum". Use-o para dizer "ainda não aponta para nada" e **sempre** teste
antes de desreferenciar um ponteiro que pode ser nulo.

:::executar erro
```c
#include <stdio.h>

int main(void) {
    int *p = NULL;
    printf("%d\n", *p);   /* desreferenciar NULL */
    return 0;
}
```
:::

## Ponteiros e vetores

O nome de um vetor, numa expressão, vira o endereço do primeiro elemento. Somar `i` a um ponteiro anda `i`
**elementos** (não bytes): `p + 1` num `int *` avança 4 bytes. E `v[i]` é, por definição, `*(v + i)`.

:::visualizar mem-ponteiros
Acompanhe `p` andando pelo vetor: `p++`, `*(p + 2)` e o laço com `p < v + 5`. A seta mostra para onde `p`
aponta a cada passo.
:::

:::preveja
```c
#include <stdio.h>

int main(void) {
    int v[4] = {5, 6, 7, 8};
    int *p = v + 1;
    printf("%d %d %d\n", *p, *(p + 2), p[1]);
    int *q = &v[3];
    printf("%d\n", (int)(q - p));
    return 0;
}
```
```saida
6 8 7
2
```
:::

Subtrair dois ponteiros do **mesmo vetor** dá quantos elementos há entre eles. Comparar (`<`, `==`) também
vale dentro do mesmo vetor.

:::quiz
Com `int v[] = {10, 20, 30}; int *p = v;`, quanto vale `*p + 1`?
- [ ] 20
- [x] 11
- [ ] o endereço de `v[1]`
---
`*` tem precedência maior que `+`: é `(*p) + 1` = 10 + 1. Para o segundo elemento seria `*(p + 1)`.
:::

## const

`const int *p` — não dá para mudar o valor apontado por `p` (mas `p` pode apontar para outro lugar). É o
jeito de uma função prometer que só vai **ler** o vetor: `int soma(const int *v, int n)`.

:::erro-comum Ponteiro não inicializado
`int *p; *p = 5;` escreve num endereço aleatório (o lixo que estava em `p`). Todo ponteiro deve nascer
apontando para algo válido ou `NULL`.
:::

:::erro-comum Devolver o endereço de uma variável local
```c
int *f(void) { int x = 3; return &x; }
```
Quando `f` termina, o quadro dela some da pilha: o endereço devolvido aponta para memória que será reusada.
O `-Wall` avisa ("address of stack memory returned").
:::

:::lacuna
Complete para zerar o vetor andando com o ponteiro.
```c
#include <stdio.h>

int main(void) {
    int v[4] = {1, 2, 3, 4};
    for (int *p = v; p < v + [[4]]; p++)
        [[*p]] = 0;
    printf("%d %d\n", v[0], v[3]);
    return 0;
}
```
```saida
0 0
```
:::

:::comparacao C# e Python
Em C# e Python as variáveis de objetos guardam **referências** (que são endereços por baixo), mas a
linguagem não deixa fazer contas com elas nem apontar para qualquer lugar. C dá esse poder — e a
responsabilidade junto. (C# tem ponteiros de verdade só em código `unsafe`.)
:::
