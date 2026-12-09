Uma **struct** agrupa variáveis de tipos diferentes sob um nome: é o "registro" do pseudocódigo e o
antepassado da classe de C# (só com dados, sem métodos).

:::executar
```c
#include <stdio.h>

struct ponto {
    int x, y;
};

typedef struct {        /* typedef: dá um nome curto ao tipo */
    char nome[30];
    int idade;
    double altura;
} Pessoa;

int main(void) {
    struct ponto p = {3, 4};
    Pessoa a = {"Ana", 20, 1.68};
    a.idade++;                          /* campo com "." */
    printf("(%d, %d)\n", p.x, p.y);
    printf("%s, %d anos, %.2f m\n", a.nome, a.idade, a.altura);
    Pessoa b = a;                       /* copia a struct inteira */
    b.idade = 50;
    printf("%d %d\n", a.idade, b.idade);
    return 0;
}
```
:::

Structs podem ser copiadas com `=`, passadas e devolvidas por funções (tudo **por valor**, campo a campo).
Mas não dá para compará-las com `==`: compare campo a campo.

## Ponteiro para struct: `->`

Para uma função mudar uma struct (ou para não copiar uma struct grande), passe o endereço. `p->campo` é
abreviação de `(*p).campo`.

:::visualizar mem-struct
`x` é uma struct na pilha (dois campos lado a lado); `p` aponta para ela, e `aprova` recebe só o endereço.
No fim, `malloc(sizeof(Aluno))` cria uma struct no heap.
:::

:::preveja
```c
#include <stdio.h>

typedef struct { int num, den; } Fracao;

void inverte(Fracao *f) {
    int t = f->num;
    f->num = f->den;
    f->den = t;
}

Fracao dobro(Fracao f) {
    f.num *= 2;
    return f;
}

int main(void) {
    Fracao a = {2, 3};
    Fracao b = dobro(a);
    inverte(&a);
    printf("%d/%d %d/%d\n", a.num, a.den, b.num, b.den);
    return 0;
}
```
```saida
3/2 4/3
```
:::

:::quiz
`Aluno *p = &x;` — qual forma **não** acessa o campo `nota` de `x`?
- [ ] `p->nota`
- [ ] `(*p).nota`
- [ ] `x.nota`
- [x] `*p.nota`
---
O `.` tem precedência maior que o `*`: `*p.nota` é `*(p.nota)`, e `p` não tem campos (é um ponteiro). Por isso existe `->`.
:::

## Vetor de structs

:::executar
```c
#include <stdio.h>

typedef struct { char nome[20]; double preco; } Produto;

int main(void) {
    Produto loja[3] = {{"caneta", 2.5}, {"caderno", 18.9}, {"borracha", 1.2}};
    double total = 0;
    for (int i = 0; i < 3; i++) {
        printf("%-10s %6.2f\n", loja[i].nome, loja[i].preco);
        total += loja[i].preco;
    }
    printf("%-10s %6.2f\n", "total", total);
    return 0;
}
```
:::

## Struct que aponta para outra: lista ligada

Uma struct pode ter um ponteiro para o **mesmo tipo**: cada nó guarda um valor e o endereço do próximo.
É a base das listas, pilhas e filas de AED.

:::visualizar mem-lista
Cada `malloc` cria um nó no heap; o campo `prox` liga um nó ao seguinte e o último aponta para `NULL`. Só
`inicio`, na pilha, sabe onde a lista começa.
:::

:::erro-comum `typedef` anônimo numa struct recursiva
Dentro da própria struct, o nome do `typedef` ainda não existe. Escreva
`typedef struct No { int valor; struct No *prox; } No;` — com o nome `struct No` repetido no campo.
:::

:::lacuna
Complete a struct do nó e o laço que percorre a lista.
```c
#include <stdio.h>
#include <stdlib.h>

typedef struct No {
    int valor;
    struct No [[*]]prox;
} No;

int main(void) {
    No c = {3, NULL}, b = {2, &c}, a = {1, &b};
    for (No *p = &a; p != NULL; p = p[[->]]prox)
        printf("%d ", p->valor);
    printf("\n");
    return 0;
}
```
```saida
1 2 3 
```
:::

:::comparacao C#
Em C#, `struct` é um tipo por valor (copiado como em C) e `class` é por referência. Uma `class` de C# se
parece com uma struct de C alocada com `malloc` e acessada sempre por ponteiro — só que com o coletor de
lixo liberando a memória.
:::
