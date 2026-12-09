Um **vetor** (*array*) é uma sequência de elementos do mesmo tipo, **lado a lado** na memória. O tamanho é
fixo e decidido na declaração; os índices vão de `0` a `tamanho - 1`.

:::executar
```c
#include <stdio.h>

int main(void) {
    int v[5] = {3, 1, 4, 1, 5};
    v[0] = 9;
    int soma = 0;
    for (int i = 0; i < 5; i++)
        soma += v[i];
    printf("soma = %d, v[0] = %d\n", soma, v[0]);
    printf("o vetor ocupa %d bytes\n", (int)sizeof v);
    return 0;
}
```
:::

- `int v[5];` sem inicializar: os valores são **lixo** (o que estava na memória).
- `int v[5] = {0};` zera todos; `int v[] = {1, 2, 3};` deduz o tamanho (3).
- `sizeof v` é o tamanho em bytes do vetor inteiro: `sizeof v / sizeof v[0]` é o número de elementos (só
  funciona onde o vetor foi declarado, não dentro de uma função que o recebeu).

## Fora dos limites

C **não confere** os índices: `v[5]` num vetor de 5 lê ou escreve a memória logo depois dele, que pertence a
outra coisa. Num computador comum isso corrompe dados em silêncio; aqui o site compila com detecção e o
programa para com uma explicação.

:::executar erro
```c
#include <stdio.h>

int main(void) {
    int v[3] = {1, 2, 3};
    for (int i = 0; i <= 3; i++)   /* <= : passa do fim! */
        printf("%d\n", v[i]);
    return 0;
}
```
:::

:::erro-comum `<=` no laço do vetor
Para um vetor de `n` elementos, o laço é `for (i = 0; i < n; i++)`. Com `<=` a última volta acessa `v[n]`,
que não existe.
:::

## Vetor como parâmetro

Ao passar um vetor para uma função, C **não copia** os elementos: passa o endereço do primeiro. Por isso a
função precisa receber também o tamanho, e o que ela muda no vetor muda o original.

:::visualizar mem-vetor-funcao
O parâmetro `v` de `soma` é uma seta para `notas` do `main`: não existe uma segunda cópia do vetor.
:::

:::preveja
```c
#include <stdio.h>

void zera(int v[], int n) {
    for (int i = 0; i < n; i++) v[i] = 0;
}

void zera_um(int x) {
    x = 0;
}

int main(void) {
    int a[3] = {4, 5, 6};
    zera_um(a[0]);
    printf("%d\n", a[0]);
    zera(a, 3);
    printf("%d\n", a[0]);
    return 0;
}
```
```saida
4
0
```
:::

:::quiz
Dentro de `void f(int v[])`, quanto vale `sizeof v` aqui (ponteiros de 64 bits)?
- [ ] o tamanho do vetor original em bytes
- [x] o tamanho de um ponteiro (8)
- [ ] o número de elementos
---
Como parâmetro, `int v[]` é só um ponteiro (`int *v`). Por isso a função precisa receber o tamanho à parte.
:::

## Matrizes

Uma matriz `int m[3][4]` é um vetor de 3 linhas, cada linha um vetor de 4 `int`, guardadas uma depois da
outra na memória (linha 0 inteira, depois a linha 1…).

:::executar
```c
#include <stdio.h>

int main(void) {
    int m[3][4];
    for (int i = 0; i < 3; i++)
        for (int j = 0; j < 4; j++)
            m[i][j] = i * 10 + j;
    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 4; j++)
            printf("%3d", m[i][j]);
        printf("\n");
    }
    return 0;
}
```
:::

Para passar uma matriz para uma função, o número de colunas tem de aparecer no tipo:
`void mostra(int m[][4], int linhas)`.

:::lacuna
Complete para somar a diagonal principal de uma matriz 3×3.
```c
#include <stdio.h>

int main(void) {
    int m[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    int s = 0;
    for (int i = 0; i < [[3]]; i++)
        s += [[m[i][i]]];
    printf("%d\n", s);
    return 0;
}
```
```saida
15
```
:::

:::comparacao Python e C#
A lista do Python cresce (`append`) e confere o índice (`IndexError`); o array do C# tem tamanho fixo mas
também confere (`IndexOutOfRangeException`) e sabe o próprio tamanho (`v.Length`). O vetor de C não sabe o
próprio tamanho nem confere nada: é só memória.
:::
