As estruturas de controle de C são as mesmas de C# e Java (essas linguagens copiaram a sintaxe de C), com
uma diferença importante: **em C não existe tipo booleano de verdade** nas versões antigas. Uma condição é
um número: `0` é falso, **qualquer outro valor** é verdadeiro.

## if / else

:::executar
```c
#include <stdio.h>

int main(void) {
    int nota = 7;
    if (nota >= 6) {
        printf("aprovado\n");
    } else if (nota >= 4) {
        printf("recuperação\n");
    } else {
        printf("reprovado\n");
    }
    printf("%d %d\n", 3 > 2, 3 < 2);   /* comparações valem 1 ou 0 */
    return 0;
}
```
:::

Operadores lógicos: `&&` (e), `||` (ou), `!` (não). Eles param assim que sabem a resposta
(*curto-circuito*): em `x != 0 && 10 / x > 1`, a divisão nem é feita quando `x` é 0.

:::erro-comum `=` no lugar de `==`
`if (x = 5)` **atribui** 5 a `x` e testa o 5 (verdadeiro): entra sempre. O `-Wall` avisa
("using the result of an assignment as a condition"). Leia os avisos do compilador.
:::

:::preveja
```c
#include <stdio.h>

int main(void) {
    int x = 0;
    if (x = 0) printf("A\n"); else printf("B\n");
    if (!x) printf("C\n");
    return 0;
}
```
```saida
B
C
```
:::

## switch

Compara um inteiro (ou `char`) com constantes. Cada `case` precisa de `break`, senão a execução **continua
no próximo** (*fall-through*).

:::executar
```c
#include <stdio.h>

int main(void) {
    char op = '*';
    int a = 6, b = 3;
    switch (op) {
        case '+': printf("%d\n", a + b); break;
        case '-': printf("%d\n", a - b); break;
        case '*':
        case 'x': printf("%d\n", a * b); break;   /* dois cases, um código */
        default:  printf("operador?\n");
    }
    return 0;
}
```
:::

## Laços

:::executar
```c
#include <stdio.h>

int main(void) {
    int i = 1;
    while (i <= 3) {             /* testa antes */
        printf("while %d\n", i);
        i++;
    }
    do {                         /* testa depois: roda pelo menos uma vez */
        printf("do %d\n", i);
        i++;
    } while (i < 3);
    for (int k = 0; k < 3; k++)  /* início; condição; passo */
        printf("for %d\n", k);
    return 0;
}
```
:::

Veja a variável do laço mudando na memória a cada volta:

:::visualizar mem-laco
A soma dos pares de 1 até n: `i` e `soma` são caixas no quadro de `main` **reescritas** a cada volta; o `if` decide se a volta soma ou não.
```entrada
4
```
:::

`break` sai do laço na hora; `continue` pula para a próxima volta.

:::quiz
Quantas vezes `x` é escrito?
```c
for (int i = 0; i < 10; i++) {
    if (i % 3 == 0) continue;
    if (i == 7) break;
    printf("x");
}
```
- [ ] 7
- [x] 4
- [ ] 5
- [ ] 6
---
`i` = 0 e 3 e 6 são pulados pelo `continue`; 1, 2, 4, 5 escrevem; em 7 o `break` encerra. Total: 4.
:::

:::lacuna
Complete para escrever os números de 10 até 1, descendo.
```c
#include <stdio.h>

int main(void) {
    for (int i = [[10]]; i [[>=]] 1; i[[--]])
        printf("%d\n", i);
    return 0;
}
```
```saida
10
9
8
7
6
5
4
3
2
1
```
:::

:::erro-comum `;` depois do `for` ou do `if`
`for (i = 0; i < 3; i++);` tem um corpo **vazio** (o `;`): o laço roda 3 vezes sem fazer nada e o bloco de
baixo roda uma vez só. O mesmo vale para `if (x > 0);`.
:::

:::comparacao Python
Python usa indentação para os blocos e `for x in range(n)`; C usa `{ }` e o `for` de três partes. O `do-while`
não existe em Python (faz-se com `while True` e `break`).
:::
