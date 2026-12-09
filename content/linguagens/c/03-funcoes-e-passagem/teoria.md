Uma função dá nome a um pedaço de código. Em C ela tem tipo de retorno, nome e parâmetros com tipo:

:::executar
```c
#include <stdio.h>

int quadrado(int x) {
    return x * x;
}

void linha(int n) {          /* void: não devolve nada */
    for (int i = 0; i < n; i++) printf("-");
    printf("\n");
}

int main(void) {
    linha(10);
    printf("%d\n", quadrado(7));
    linha(10);
    return 0;
}
```
:::

## Protótipos

O compilador lê o arquivo de cima para baixo: para chamar uma função antes de defini-la, **declare** o
protótipo (assinatura com `;`) antes. É exatamente o que vai nos arquivos `.h`.

:::executar
```c
#include <stdio.h>

int maior(int a, int b);     /* protótipo */

int main(void) {
    printf("%d\n", maior(3, 9));
    return 0;
}

int maior(int a, int b) {    /* definição */
    return a > b ? a : b;
}
```
:::

## Passagem por valor

Em C, **todo argumento é copiado**: a função recebe uma cópia, num quadro novo da pilha. Mudar o parâmetro
não muda a variável de quem chamou.

:::preveja
```c
#include <stdio.h>

void dobra(int x) {
    x = x * 2;
    printf("dentro: %d\n", x);
}

int main(void) {
    int a = 5;
    dobra(a);
    printf("fora: %d\n", a);
    return 0;
}
```
```saida
dentro: 10
fora: 5
```
:::

## "Por referência": passando o endereço

Para a função mudar uma variável de fora, passamos o **endereço** dela (`&a`); o parâmetro é um ponteiro
(`int *p`) e `*p` é "a variável para onde `p` aponta". Tecnicamente ainda é passagem por valor (o endereço
é copiado), mas o efeito é o de uma referência.

:::visualizar mem-troca
Repare: `troca` ganha um quadro próprio na pilha, e `a` e `b` lá dentro são **setas** para `x` e `y` do
`main`. Mexer em `*a` muda `x`.
:::

:::erro-comum Trocar sem ponteiros
`void troca(int a, int b) { int t = a; a = b; b = t; }` troca só as **cópias**: quando a função termina, o
quadro dela some e `x` e `y` continuam iguais.
:::

:::quiz
Com `void f(int *p) { *p = *p + 1; }` e `int n = 4;`, qual chamada faz `n` virar 5?
- [ ] `f(n);`
- [x] `f(&n);`
- [ ] `f(*n);`
- [ ] `*f(n);`
---
`f` espera um endereço de `int`: `&n`. (`f(n)` passaria o número 4 como se fosse endereço; o compilador reclama.)
:::

## Recursão

Uma função pode chamar a si mesma; cada chamada tem o **seu** quadro na pilha, com as suas variáveis.

:::executar
```c
#include <stdio.h>

int fatorial(int n) {
    if (n <= 1) return 1;          /* caso base */
    return n * fatorial(n - 1);    /* caso recursivo */
}

int main(void) {
    for (int i = 0; i <= 5; i++)
        printf("%d! = %d\n", i, fatorial(i));
    return 0;
}
```
:::

:::erro-comum Recursão sem caso base
Sem um caso que pare, a pilha cresce até acabar: aqui o programa é interrompido com "pilha estourou"
(*stack overflow*).
:::

:::lacuna
Complete a função que devolve a soma e o produto pelos ponteiros.
```c
#include <stdio.h>

void contas(int a, int b, int [[*]]s, int *p) {
    [[*]]s = a + b;
    *p = a * b;
}

int main(void) {
    int s, p;
    contas(3, 4, [[&]]s, &p);
    printf("%d %d\n", s, p);
    return 0;
}
```
```saida
7 12
```
:::

:::comparacao C#
C# tem `ref` e `out` para isso (`Troca(ref x, ref y)`), sem ponteiros à vista. Python não tem nada parecido:
devolve-se uma tupla (`return a + b, a * b`).
:::
