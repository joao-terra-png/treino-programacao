Programas de verdade têm milhares de linhas, divididas em **módulos**. Em C, um módulo é um par de arquivos:

- **`lista.h`** (*header*, cabeçalho): a **interface** — tipos e protótipos, o que os outros podem usar;
- **`lista.c`**: a **implementação** — o código das funções e o que deve ficar escondido.

Quem usa o módulo faz `#include "lista.h"` (aspas para arquivos do projeto, `< >` para os do sistema).

:::nota Arquivos de verdade, em abas
Os primeiros exercícios deste tópico simulam os arquivos com comentários (`/* lista.h */`, `/* lista.c */`,
`/* main.c */`). Os últimos têm **arquivos de verdade**: cada um numa aba em cima do editor, e os marcados com
**pronto** não podem ser mudados. O site compila todos os `.c` juntos, como `gcc main.c lista.c` faria.
:::

## Como fica num projeto

```c
/* ---------- fracao.h ---------- */
#ifndef FRACAO_H          /* "include guard": evita incluir duas vezes */
#define FRACAO_H

typedef struct { int num, den; } Fracao;

Fracao fracao(int num, int den);
Fracao soma(Fracao a, Fracao b);
void imprime(Fracao f);

#endif
```

```c
/* ---------- fracao.c ---------- */
#include <stdio.h>
#include "fracao.h"

static int mdc(int a, int b) {   /* static: só existe dentro de fracao.c */
    while (b) { int t = a % b; a = b; b = t; }
    return a < 0 ? -a : a;
}

Fracao fracao(int num, int den) { /* ... */ }
```

```c
/* ---------- main.c ---------- */
#include "fracao.h"

int main(void) {
    imprime(soma(fracao(1, 2), fracao(1, 3)));
    return 0;
}
```

E a compilação junta tudo: `gcc -Wall main.c fracao.c -o programa`. Cada `.c` é compilado separadamente
(vira um `.o`, *arquivo objeto*), e o **ligador** (*linker*) conecta as chamadas de `main.o` às funções de
`fracao.o`. Mudou só `fracao.c`? Basta recompilar ele — é para isso que existem o `make` e os `Makefile`.

## `#include` é copiar e colar

O pré-processador substitui o `#include` pelo conteúdo do arquivo. Por isso o `.h` só deve ter
**declarações** (tipos, protótipos, `extern`): se tivesse a definição de uma função, ela apareceria em
todos os `.c` que o incluem, e o ligador reclamaria de definição duplicada.

:::quiz
Onde deve ficar o **código** da função `soma` do TAD Fração?
- [ ] em `fracao.h`, para todo mundo ver
- [x] em `fracao.c`
- [ ] em `main.c`
---
O `.h` só declara (`Fracao soma(Fracao a, Fracao b);`). A definição fica no `.c`, compilada uma vez só.
:::

## `static` e variáveis globais

Uma variável declarada fora das funções é **global**: existe do início ao fim do programa, numa área
própria da memória (nem pilha, nem heap). Com `static`, ela (ou uma função) fica **visível só no próprio
arquivo**: é assim que um módulo esconde o seu estado.

:::visualizar mem-global
`chamadas` fica na área de dados globais: as duas chamadas de `dobro` (cada uma com o seu quadro e o seu `r`)
mexem na **mesma** variável.
:::

:::preveja
```c
#include <stdio.h>

static int proximo_id = 1;        /* estado escondido do módulo */

int novo_id(void) {
    return proximo_id++;
}

int conta(void) {
    static int vezes = 0;         /* static local: mantém o valor entre chamadas */
    return ++vezes;
}

int main(void) {
    int a = novo_id(), b = novo_id();
    conta(); conta();
    printf("%d %d %d\n", a, b, conta());
    return 0;
}
```
```saida
1 2 3
```
:::

:::erro-comum Globais para tudo
Variáveis globais deixam qualquer função mudar qualquer coisa: fica difícil saber quem mudou o quê. Prefira
parâmetros e valores de retorno; use global (de preferência `static`) só para o estado interno de um
módulo.
:::

## TAD: tipo abstrato de dados

Um **TAD** é um tipo definido pelas **operações** (a interface), não pela representação. Quem usa a pilha
chama `empilha`/`desempilha` e não sabe se por dentro há um vetor ou uma lista ligada — dá para trocar a
implementação sem mexer no resto do programa. É a ideia central da disciplina de AED, e o antepassado das
classes com campos privados.

:::comparacao C# e Python
Em C# o módulo é a **classe** (com `private`/`public`) e o *namespace*; os projetos são compilados juntos sem
`.h`. Em Python cada arquivo `.py` é um módulo e `import` traz os nomes dele; o `_` no começo do nome indica
"interno" (por convenção).
:::
