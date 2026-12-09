Ordenar é colocar em ordem (aqui, crescente). Os algoritmos **elementares** são curtos, fáceis de acertar e
Θ(n²) no pior caso — ótimos para vetores pequenos e para entender as ideias que os eficientes refinam.

Duas propriedades para observar em cada um:

- **Estável**: elementos iguais mantêm a ordem relativa da entrada (importa ao ordenar registros por uma chave).
- **In-place**: usa só O(1) de memória extra além do vetor.

## Bubble sort

Percorre o vetor trocando vizinhos fora de ordem; a cada passada, o maior que restava "borbulha" até o fim. Se
uma passada não troca nada, já está ordenado.

:::visualizar bubble-sort
Repare nas posições do fim ficando verdes (prontas) uma por passada.
:::

## Selection sort

A passada `i` **seleciona** o menor de `v[i..n−1]` e troca com `v[i]`. Sempre `n(n − 1)/2` comparações, seja qual
for a entrada, mas no máximo `n − 1` trocas.

:::visualizar selection-sort
O menor da parte não ordenada vai direto para o lugar final.
:::

## Insertion sort

A passada `i` pega `v[i]` e o **insere** no lugar certo do prefixo já ordenado, deslocando os maiores uma casa
para a direita — como arrumar cartas na mão. No vetor quase ordenado é quase linear: é o melhor dos três na
prática e é usado dentro de algoritmos eficientes para trechos pequenos.

:::visualizar insertion-sort
O prefixo esquerdo está sempre ordenado (o invariante).
:::

```c
void insertion_sort(int *v, int n) {
    for (int i = 1; i < n; i++) {
        int x = v[i], j = i - 1;
        while (j >= 0 && v[j] > x) {   /* > e não >=: mantém a estabilidade */
            v[j + 1] = v[j];
            j--;
        }
        v[j + 1] = x;
    }
}
```

## Shell sort

O insertion sort é lento porque cada elemento anda **uma** casa por vez. O shell sort faz insertion sorts entre
elementos a uma distância `h` (o *gap*), começando grande e diminuindo até 1: os elementos dão saltos longos
primeiro. Com boas sequências de gaps fica bem abaixo de n² (a análise exata ainda é um problema em aberto).

:::visualizar shell-sort
Com gap 5, cada grupo tem só dois elementos; com gap 1 é um insertion sort comum, mas sobre um vetor quase
ordenado.
:::

## Comparando

| Algoritmo | Melhor | Pior | Estável | In-place |
|---|---|---|---|---|
| Bubble (com parada) | Θ(n) | Θ(n²) | sim | sim |
| Selection | Θ(n²) | Θ(n²) | **não** | sim |
| Insertion | Θ(n) | Θ(n²) | sim | sim |
| Shell | Θ(n log n) | depende dos gaps | não | sim |

:::quiz
Por que o selection sort **não** é estável?
- [ ] Porque faz muitas comparações
- [x] Porque a troca de longa distância pode pular um elemento igual
- [ ] Porque não é in-place
---
Em `3a 3b 1`, a primeira passada troca `3a` com `1`: fica `1 3b 3a`. O `3a`, que vinha antes, passou para depois
do `3b`.
:::

:::quiz
Qual faz menos trocas (escritas no vetor) num vetor em ordem decrescente de `n` elementos?
- [x] Selection sort
- [ ] Bubble sort
- [ ] Insertion sort
---
O selection faz no máximo `n − 1` trocas. Bubble e insertion movem cada inversão: `n(n − 1)/2`.
:::

:::medicao bubble selection insertion
Os três são Θ(n²), mas com constantes diferentes. Em "comparações", o selection é sempre igual; os outros dependem
da entrada (aqui, aleatória).
:::

:::comparacao Python e C#
Ninguém implementa ordenação no dia a dia: `sorted(v)` / `v.sort()` no Python (Timsort, estável) e
`Array.Sort` / `List.Sort` no C# (introsort, **não** estável; `OrderBy` do LINQ é estável). Mas é implementando que
se aprende a analisar.
:::
