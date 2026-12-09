Dois programas resolvem o mesmo problema. Qual é melhor? Medir o tempo no relógio depende do computador, da
linguagem e até do que mais estava rodando. A **análise de algoritmos** responde de um jeito que não depende
de nada disso: **contamos as operações** que o algoritmo faz em função do tamanho da entrada, `n`.

:::nota As linguagens desta trilha
A teoria usa C (a linguagem da disciplina), mas os exercícios de implementação aceitam C, Python e C# — escolha
no seletor da tela do exercício.
:::

## Modelo de custo

Supomos que cada operação simples (atribuição, comparação, conta aritmética, acesso `v[i]`) custa uma unidade
de tempo. Não precisamos contar tudo: basta a **operação dominante**, a que mais se repete.

:::executar
```c
#include <stdio.h>

int main(void) {
    int v[] = {4, 9, 2, 7, 12, 5, 8};
    int n = 7, maior = v[0], comparacoes = 0;
    for (int i = 1; i < n; i++) {
        comparacoes++;              /* a operação dominante */
        if (v[i] > maior) maior = v[i];
    }
    printf("maior = %d, comparações = %d (sempre n - 1)\n", maior, comparacoes);
    return 0;
}
```
:::

Achar o maior faz exatamente `n − 1` comparações, seja qual for o vetor. Na **busca linear** não é assim: o
custo depende de onde está o valor.

## Melhor, pior e caso médio

:::visualizar busca-linear
Mude o valor procurado e veja o contador de comparações: se ele está na primeira posição, 1 comparação; se
está no fim ou não existe, `n`.
:::

- **Melhor caso**: a entrada mais favorável (x na posição 0): 1 comparação.
- **Pior caso**: a mais desfavorável (x ausente): `n` comparações. É o que mais usamos — é uma **garantia**.
- **Caso médio**: a média sobre todas as entradas, supondo uma distribuição. Se x está presente e cada
  posição é igualmente provável: `(1 + 2 + … + n) / n = (n + 1) / 2`.

:::quiz
No insertion sort, qual entrada é o **melhor** caso?
- [x] O vetor já ordenado
- [ ] O vetor em ordem decrescente
- [ ] Todos os valores diferentes
---
Já ordenado, cada elemento é comparado uma vez com o anterior e fica onde está: `n − 1` comparações. Em ordem
decrescente cada um anda até o começo: `n(n − 1)/2` (o pior caso).
:::

## Contando laços

:::preveja
Quantas vezes `c++` executa para `n = 5`?
```c
#include <stdio.h>

int main(void) {
    int n = 5, c = 0;
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++)
            c++;
    printf("%d\n", c);
    return 0;
}
```
```saida
15
```
:::

Para `i = 0`, `j` roda 5 vezes; para `i = 1`, 4… Total `5 + 4 + 3 + 2 + 1 = n(n + 1)/2 = 15`. Somas como essa
aparecem o tempo todo: `1 + 2 + … + n = n(n + 1)/2`.

:::quiz
Quantas vezes o corpo deste laço executa?
```c
for (int i = 1; i < n; i = i * 2) x++;
```
- [ ] n
- [ ] n / 2
- [x] ⌈log₂ n⌉
- [ ] n²
---
`i` vale 1, 2, 4, 8… e dobra a cada volta: chega em `n` depois de ≈ log₂ n voltas.
:::

## E na prática?

Contar operações prevê o **formato** do crescimento. Meça aqui no seu navegador e compare com a curva teórica:

:::medicao busca-linear insertion merge
Busca linear cresce como `n`, insertion sort como `n²` e merge sort como `n log n`. Troque para
"comparações": as curvas medidas ficam exatamente em cima das teóricas.
:::

:::erro-comum Medir com uma entrada só
Um tempo medido uma vez, com um tamanho só, não diz como o algoritmo **cresce**. Meça vários tamanhos, repita, e
desconfie de entradas pequenas (o tempo de "esquentar" domina).
:::

:::comparacao Python e C#
O mesmo algoritmo leva tempos bem diferentes em C, C# e Python (Python costuma ser 10 a 100 vezes mais lento em
laços), mas **cresce do mesmo jeito**: dobrar `n` num O(n²) multiplica o tempo por 4 nas três linguagens.
:::
