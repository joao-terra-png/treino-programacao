Arquivos guardam dados **depois** que o programa termina. Em C, um arquivo aberto é representado por um
`FILE *` (um ponteiro para uma struct da biblioteca que guarda a posição de leitura, o buffer etc.).

:::nota Arquivos neste site
O seu programa roda com um sistema de arquivos **em memória**: dá para criar, gravar, fechar e reabrir
arquivos durante a execução, mas eles somem quando ela termina. Para os exercícios isso basta.
:::

## Abrir, usar, fechar

:::executar
```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "w");      /* w: cria (ou apaga) para gravar */
    if (f == NULL) {
        printf("não abriu\n");
        return 1;
    }
    fprintf(f, "%d %d %d\n", 7, 9, 6);       /* igual ao printf, mas no arquivo */
    fclose(f);

    f = fopen("notas.txt", "r");             /* r: lê */
    if (f == NULL) return 1;
    int x, soma = 0;
    while (fscanf(f, "%d", &x) == 1)          /* devolve quantos itens leu */
        soma += x;
    fclose(f);
    printf("soma = %d\n", soma);
    return 0;
}
```
:::

| Modo | Abre para | Se não existe | Se existe |
|---|---|---|---|
| `"r"` | ler | devolve `NULL` | lê do começo |
| `"w"` | gravar | cria | **apaga o conteúdo** |
| `"a"` | acrescentar no fim | cria | grava depois do que já existe |
| `"r+"`, `"w+"`, `"a+"` | ler e gravar | (como r / w / a) | |
| `"rb"`, `"wb"`… | o mesmo, em binário | | |

:::visualizar mem-arquivo
O `FILE *f` na pilha aponta para a struct `FILE` no heap, criada pelo `fopen`. Os bytes que o `fprintf`
grava aparecem no "disco", caractere por caractere — inclusive os espaços e o `'\n'`.
:::

## Ler linha a linha

`fgets(buffer, tamanho, f)` lê uma linha (até o `'\n'`, inclusive) e devolve `NULL` no fim do arquivo.
`fputs(texto, f)` grava. O teclado e a tela também são `FILE *`: `stdin`, `stdout` e `stderr`.

:::executar
```c
#include <stdio.h>

int main(void) {
    char linha[100];
    int n = 0;
    while (fgets(linha, sizeof linha, stdin) != NULL)
        printf("%d: %s", ++n, linha);
    fprintf(stderr, "lidas %d linhas\n", n);   /* vai para a saída de erro */
    return 0;
}
```
```entrada
primeira
segunda
terceira
```
:::

## Separando campos: sscanf

`sscanf(texto, formato, ...)` é um `scanf` que lê de uma string. Com `%[^;]` (tudo até o `;`) dá para ler
arquivos CSV:

:::preveja
```c
#include <stdio.h>

int main(void) {
    char nome[30];
    int idade;
    double nota;
    int lidos = sscanf("Bia;21;8.5", "%29[^;];%d;%lf", nome, &idade, &nota);
    printf("%d campos: %s %d %.1f\n", lidos, nome, idade, nota);
    return 0;
}
```
```saida
3 campos: Bia 21 8.5
```
:::

:::erro-comum Não testar o `fopen`
Se o arquivo não existe (no modo `"r"`) ou não há permissão, `fopen` devolve `NULL`, e o primeiro `fscanf`
com esse ponteiro derruba o programa. Sempre `if (f == NULL)`.
:::

:::erro-comum `while (!feof(f))`
`feof` só fica verdadeiro **depois** de uma leitura que falhou; o laço `while (!feof(f)) { fscanf(...); ... }`
processa o último valor duas vezes. Teste o retorno da própria leitura: `while (fscanf(f, "%d", &x) == 1)`.
:::

:::quiz
Um programa abre `"dados.txt"` com `"w"`, grava uma linha e fecha; depois abre com `"w"` de novo e grava
outra. Quantas linhas o arquivo tem no fim?
- [x] 1
- [ ] 2
- [ ] 0
---
O modo `"w"` apaga o conteúdo ao abrir. Para manter a primeira linha, a segunda abertura teria de ser `"a"`.
:::

:::lacuna
Complete para gravar três números e depois lê-los de volta.
```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("n.txt", [["w"]]);
    if (!f) return 1;
    for (int i = 1; i <= 3; i++) [[fprintf]](f, "%d\n", i * 10);
    fclose(f);
    f = fopen("n.txt", "r");
    if (!f) return 1;
    int x;
    while (fscanf(f, "%d", &x) == [[1]]) printf("%d ", x);
    [[fclose]](f);
    printf("\n");
    return 0;
}
```
```saida
10 20 30 
```
:::

:::comparacao Python e C#
Python: `with open("n.txt") as f: for linha in f: ...` (o `with` fecha sozinho). C#: `File.ReadAllLines`,
`StreamReader` com `using`. Em C, fechar é com você — e um arquivo gravado e não fechado pode perder o que
ainda estava no buffer.
:::
