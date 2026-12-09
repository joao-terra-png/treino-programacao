## Algoritmos gulosos

Um algoritmo **guloso** constrói a solução com uma sequência de escolhas que parecem as melhores **agora**, sem
nunca voltar atrás. Quando funciona, é simples e rápido (muitas vezes só uma ordenação e um laço). O difícil é
**provar** que funciona — e muitas vezes não funciona.

### Seleção de atividades

Dadas atividades com início e fim, escolher o maior número sem sobreposição. O guloso certo: ordenar pelo **fim** e
pegar cada atividade que começa depois do fim da última escolhida.

:::visualizar selecao-de-atividades
Veja na tabela quais são escolhidas e quais descartadas, e por quê.
```entrada
1-4 3-5 0-6 5-7 3-9 5-9 6-10 8-11 8-12 2-14 12-16
```
:::

Por que funciona (argumento de **troca**): numa solução ótima qualquer, troque a primeira atividade pela que termina
mais cedo de todas. Ela termina antes ou junto, então não conflita com as outras: a solução continua válida e com o
mesmo tamanho. Repita o argumento no que sobra.

:::quiz
Qual destes critérios gulosos **sempre** dá o maior número de atividades?
- [ ] a que começa mais cedo
- [ ] a mais curta
- [x] a que termina mais cedo
- [ ] a que tem menos conflitos com as outras
---
Começa mais cedo: uma atividade longa que começa primeiro bloqueia todas. Mais curta: uma curta no meio pode
derrubar duas longas que não se cruzam. "Menos conflitos" também tem contraexemplo. Termina mais cedo é a que
deixa mais tempo livre.
:::

### Quando o guloso falha

Dar troco com o **menor número de moedas** pegando sempre a maior que cabe funciona com 1, 5, 10, 25 — mas, com
moedas 1, 3 e 4 e valor 6, o guloso dá 4 + 1 + 1 (três moedas) e o ótimo é 3 + 3 (duas). Aí entra a programação
dinâmica (tópico 27).

:::visualizar troco
Troque o método entre "programação dinâmica" e "guloso" e compare.
```entrada
1 3 4
6
guloso
```
:::

Outros gulosos clássicos: Prim, Kruskal e Dijkstra; o código de **Huffman** (juntar sempre as duas menores
frequências); escalonar tarefas por prazo para minimizar o maior atraso; a mochila **fracionária** (pegar pelo
maior valor por quilo — na mochila 0/1 isso falha).

## Divisão e conquista

1. **Divida** o problema em partes menores do mesmo tipo;
2. **conquiste** cada parte recursivamente;
3. **combine** as respostas.

Exemplos que você já viu: busca binária, merge sort, quick sort, potência rápida. O custo sai de uma recorrência,
quase sempre resolvida pelo **Teorema Mestre** (tópico 3).

:::teorema-mestre 2 2 1
O merge sort: duas metades e uma junção linear.
:::

### Par de pontos mais próximo

Força bruta: O(n²). Divisão e conquista: ordene por x, divida pela reta do meio, resolva cada metade (melhor distância
`d`). O par que cruza a reta só pode estar na **faixa** de largura `2d` em volta dela; ordenando a faixa por y, cada
ponto só precisa ser comparado com os poucos seguintes (no máximo 7) que estão a menos de `d` na vertical.
`T(n) = 2T(n/2) + O(n log n)` = O(n log² n) (O(n log n) com cuidado na ordenação).

:::preveja
```c
#include <stdio.h>

/* maior elemento por divisão e conquista, contando as chamadas */
int chamadas = 0;

int maior(int *v, int ini, int fim) {
    chamadas++;
    if (ini == fim) return v[ini];
    int meio = (ini + fim) / 2;
    int a = maior(v, ini, meio), b = maior(v, meio + 1, fim);
    return a > b ? a : b;
}

int main(void) {
    int v[] = {3, 9, 2, 7, 5, 1, 8, 6};
    printf("%d %d\n", maior(v, 0, 7), chamadas);
    return 0;
}
```
```saida
9 15
```
:::

:::erro-comum "Parece guloso, então é"
Sem uma prova (troca, "fica sempre à frente"), teste o guloso contra a força bruta em entradas pequenas aleatórias.
Um contraexemplo de 3 elementos costuma aparecer em segundos.
:::

:::nota Divisão e conquista × programação dinâmica
Se as partes são **independentes** (as metades do merge sort não têm nada em comum), divisão e conquista. Se as
mesmas subpartes aparecem várias vezes (Fibonacci, troco), a recursão repete trabalho: memoize, e você tem
programação dinâmica.
:::

:::comparacao Python e C#
Os dois ordenam com chave: `sorted(at, key=lambda a: a[1])` em Python; `Array.Sort(at, (x, y) => x.Fim.CompareTo(y.Fim))`
em C#. O resto do guloso é um laço.
:::
