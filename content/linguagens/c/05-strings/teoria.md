Em C não existe um tipo "string": um texto é um **vetor de `char` terminado pelo caractere nulo `'\0'`**
(o byte 0). Todas as funções de texto andam pelo vetor até encontrar esse terminador.

:::visualizar mem-string
`nome` é um vetor de 8 bytes no quadro de `main`: "Ana" usa 3, o `'\0'` usa 1 e o resto sobra. `msg`
aponta para um texto literal, que fica numa área separada (só leitura).
:::

:::executar
```c
#include <stdio.h>

int main(void) {
    char s[10] = "oi";
    printf("%s tem os códigos %d %d %d\n", s, s[0], s[1], s[2]);
    s[0] = 'O';
    printf("%s\n", s);
    return 0;
}
```
:::

:::erro-comum Esquecer o espaço do `'\0'`
`char s[3] = "Ana";` não tem lugar para o terminador: o `printf("%s")` continua lendo a memória depois do
vetor até achar um 0 por acaso. Para um texto de `n` letras, reserve `n + 1`.
:::

## Lendo texto

- `scanf("%99s", s)` lê **uma palavra** (para no espaço). O `99` impede de passar do tamanho (para `char s[100]`).
  Repare: **sem `&`**, porque `s` já é o endereço do vetor.
- `fgets(s, sizeof s, stdin)` lê **a linha inteira**, com espaços, e guarda também o `'\n'` do fim.

:::executar
```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char linha[100];
    fgets(linha, sizeof linha, stdin);
    linha[strcspn(linha, "\n")] = '\0';     /* tira o \n */
    printf("[%s] tem %d caracteres\n", linha, (int)strlen(linha));
    return 0;
}
```
```entrada
bom dia, turma
```
:::

## string.h

| Função | Faz |
|---|---|
| `strlen(s)` | tamanho (sem o `'\0'`) |
| `strcpy(dest, orig)` | copia `orig` para `dest` |
| `strcat(dest, orig)` | acrescenta `orig` no fim de `dest` |
| `strcmp(a, b)` | 0 se iguais; negativo se `a` vem antes; positivo se depois |
| `strchr(s, c)` | ponteiro para a primeira ocorrência de `c` (ou `NULL`) |
| `strstr(s, t)` | ponteiro para a primeira ocorrência do texto `t` (ou `NULL`) |

E `ctype.h`: `isdigit`, `isalpha`, `isspace`, `toupper`, `tolower`…

:::erro-comum Comparar strings com `==`
`if (a == b)` compara os **endereços** dos vetores, não o conteúdo: dá falso mesmo com textos iguais. Use
`strcmp(a, b) == 0`. Do mesmo jeito, `a = b;` não copia texto (nem compila, se `a` for vetor): use `strcpy`.
:::

:::preveja
```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char a[20] = "casa";
    char b[20] = "casa";
    printf("%d\n", a == b);
    printf("%d\n", strcmp(a, b) == 0);
    strcat(a, "co");
    printf("%s %d\n", a, (int)strlen(a));
    return 0;
}
```
```saida
0
1
casaco 6
```
:::

:::quiz
Quantos bytes, no mínimo, precisa ter o vetor para guardar a palavra `"aula"`?
- [ ] 4
- [x] 5
- [ ] 8
---
4 letras + o `'\0'` = 5.
:::

:::lacuna
Complete para contar os dígitos de uma linha.
```c
#include <stdio.h>
#include <ctype.h>

int main(void) {
    char s[] = "UFSCar 2026, sala 105";
    int n = 0;
    for (int i = 0; s[i] != [['\0']]; i++)
        if ([[isdigit]](s[i])) n++;
    printf("%d\n", n);
    return 0;
}
```
```saida
7
```
:::

:::comparacao Python e C#
Em Python e C# a string é um objeto que sabe o próprio tamanho, é imutável e se compara com `==`. Em C ela é
memória comum: você pode mudar letra por letra, mas também pode passar do fim.
:::
