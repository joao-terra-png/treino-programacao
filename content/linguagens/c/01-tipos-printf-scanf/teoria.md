C é a linguagem em que foram escritos o Linux, o Python (o interpretador), o Git e boa parte do que roda
"embaixo" dos outros programas. Ela é **compilada** e **próxima da máquina**: você decide o tamanho de cada
variável e, mais adiante, mexe diretamente nos endereços da memória. Aqui o seu código é compilado pelo
clang em WebAssembly, no próprio navegador, com avisos ligados (`-Wall`) e com detecção de vários erros de
memória.

## O primeiro programa

:::executar
```c
#include <stdio.h>

int main(void) {
    printf("Olá, C!\n");
    int ano = 2026;
    printf("Estamos em %d\n", ano);
    return 0;
}
```
:::

- `#include <stdio.h>` traz as funções de entrada e saída (`printf`, `scanf`). Sem ele o compilador não
  sabe o que é `printf`.
- Todo programa começa em `main`. O `return 0;` diz ao sistema que deu tudo certo.
- Cada comando termina com `;` e os blocos ficam entre `{ }`.
- `\n` é a quebra de linha: o `printf` **não** pula linha sozinho.

## Variáveis e tipos

Toda variável tem um tipo, e o tipo decide **quantos bytes** ela ocupa e como esses bytes são lidos.
Veja as variáveis aparecendo na memória (cada caixinha é um byte do quadro de `main`):

:::visualizar mem-variaveis
Cada declaração reserva espaço na **pilha** (o quadro da função `main`). Repare no tamanho de cada uma e
nos endereços, que descem de 4 em 4, de 8 em 8…
:::

| Tipo | Tamanho aqui | Guarda | Formato no printf |
|---|---|---|---|
| `char` | 1 byte | um caractere (na verdade, um número de −128 a 127) | `%c` (letra) ou `%d` (código) |
| `int` | 4 bytes | inteiros de −2 147 483 648 a 2 147 483 647 | `%d` |
| `long long` | 8 bytes | inteiros até ≈ 9,2 × 10¹⁸ | `%lld` |
| `float` | 4 bytes | real com ≈ 7 dígitos | `%f` |
| `double` | 8 bytes | real com ≈ 15 dígitos | `%f` (printf), `%lf` (scanf) |

:::executar
```c
#include <stdio.h>

int main(void) {
    printf("int: %d bytes\n", (int)sizeof(int));
    printf("double: %d bytes\n", (int)sizeof(double));
    char c = 'A';
    printf("%c vale %d\n", c, c);
    return 0;
}
```
:::

:::nota O tamanho depende da máquina
O padrão de C só garante mínimos (um `int` tem *pelo menos* 16 bits). Nos computadores de hoje (e aqui)
`int` tem 4 bytes, mas num microcontrolador como o do Arduino Uno ele tem só 2. Por isso existe `sizeof`.
:::

## printf: formatos

O primeiro argumento é o texto com "buracos" (`%d`, `%f`…); os outros preenchem os buracos, na ordem.

:::executar
```c
#include <stdio.h>

int main(void) {
    double pi = 3.14159265;
    printf("[%f]\n", pi);      /* 6 casas por padrão */
    printf("[%.2f]\n", pi);    /* 2 casas */
    printf("[%8.3f]\n", pi);   /* largura 8, 3 casas */
    printf("[%5d]\n", 42);     /* alinhado à direita */
    printf("[%-5d]\n", 42);    /* alinhado à esquerda */
    printf("[%05d]\n", 42);    /* completa com zeros */
    printf("100%%\n");         /* %% escreve um % */
    return 0;
}
```
:::

:::preveja
O que este programa escreve?
```c
#include <stdio.h>

int main(void) {
    int a = 7, b = 2;
    printf("%d %d\n", a / b, a % b);
    printf("%.1f\n", a / 2.0);
    return 0;
}
```
```saida
3 1
3.5
```
:::

## scanf: lendo do teclado

`scanf` usa os mesmos formatos, mas recebe o **endereço** de cada variável (`&x`): ele precisa saber
*onde* guardar o que leu.

:::executar
```c
#include <stdio.h>

int main(void) {
    int idade;
    double altura;
    scanf("%d %lf", &idade, &altura);
    printf("%d anos, %.2f m\n", idade, altura);
    return 0;
}
```
```entrada
19 1.75
```
:::

:::erro-comum Esquecer o `&` no scanf
`scanf("%d", idade);` passa o **valor** (lixo, porque `idade` ainda não tem valor) como se fosse um endereço:
o programa escreve num lugar qualquer da memória e costuma travar. O `-Wall` avisa: leia os avisos!
:::

:::erro-comum `%f` no scanf de um double
No `printf`, `%f` serve para `float` e `double`. No `scanf`, `%f` é para `float` e **`%lf` para `double`**.
Trocar dá valores absurdos.
:::

:::quiz
Qual linha lê corretamente um `double` chamado `x`?
- [ ] `scanf("%f", &x);`
- [x] `scanf("%lf", &x);`
- [ ] `scanf("%lf", x);`
- [ ] `scanf("%d", &x);`
---
Para `double` o formato é `%lf`, e o scanf precisa do endereço: `&x`.
:::

## Divisão inteira e conversão

Entre dois inteiros, `/` é a **divisão inteira** (descarta a parte fracionária, truncando em direção ao zero)
e `%` é o resto. Para a divisão real, pelo menos um dos lados tem de ser real; uma **conversão** (*cast*)
resolve:

:::executar
```c
#include <stdio.h>

int main(void) {
    int soma = 15, n = 4;
    printf("%d\n", soma / n);              /* 3 */
    printf("%f\n", (double)soma / n);      /* 3.750000 */
    printf("%d %d\n", -7 / 2, -7 % 2);     /* -3 -1 */
    return 0;
}
```
:::

:::lacuna
Complete para mostrar a média com uma casa decimal (para 7 e 8: `7.5`).
```c
#include <stdio.h>

int main(void) {
    int a = 7, b = 8;
    printf("[[%.1f]]\n", ([[double]])(a + b) / 2);
    return 0;
}
```
```saida
7.5
```
:::

:::comparacao Python e C#
Em Python, `7 / 2` dá `3.5` e `7 // 2` dá `3`; em C e C#, `7 / 2` dá `3`. E em Python os inteiros não têm
limite; em C um `int` estoura em 2 147 483 647 (e estouro com sinal é **comportamento indefinido**: aqui o
programa para e avisa).
:::
