Uma **tabela de dispersão** (*hash table*) guarda chaves num vetor de `m` posições, e a posição de cada chave é
calculada por uma **função de dispersão** `h(k)`. Com uma boa `h`, inserir, buscar e remover custam O(1) em
média — é o que está por trás do `dict` do Python e do `Dictionary` do C#.

## Funções de dispersão

- Inteiros: `h(k) = k mod m`, com `m` **primo** (com `m` = 100, só os dois últimos dígitos importam).
- Textos: combine os caracteres, por exemplo `h = h·31 + c` para cada caractere, e tire o `mod m` no fim (ou a
  cada passo, para não estourar).
- Uma boa função espalha as chaves de modo que pareçam aleatórias; uma ruim (como "primeira letra") amontoa.

Duas chaves com a mesma posição formam uma **colisão**. Com mais chaves que posições, colisões são inevitáveis
(princípio da casa dos pombos); a questão é como tratá-las.

## Encadeamento

Cada posição guarda uma **lista** das chaves que caíram nela. O **fator de carga** `α = n/m` é o tamanho médio
das listas: com α limitado (por exemplo ≤ 1), cada operação custa O(1 + α) em média.

:::visualizar hash-encadeamento
Insira mais chaves que o tamanho e veja o *rehash*: quando α passa de 1, a tabela cresce para um primo ≥ 2m e
todas as chaves são reinseridas.
```entrada
15 8 22 4 29 11 36 1 43
7
```
:::

## Endereçamento aberto

Tudo fica no próprio vetor. Numa colisão, tentamos outras posições numa ordem fixa (a **sondagem**):

| sondagem | i-ésima tentativa | problema |
|---|---|---|
| linear | `(h + i) mod m` | formam-se blocos contíguos (*agrupamento primário*) |
| quadrática | `(h + i²) mod m` | chaves com o mesmo `h` seguem o mesmo caminho |
| dupla | `(h + i·h₂(k)) mod m` | a melhor das três; `h₂` nunca pode dar 0 |

:::visualizar hash-aberto
Compare as três sondagens com as mesmas chaves. Aqui a tabela cresce quando α passaria de 0,7.
```entrada
15 8 22 4 29 11 36
11
linear
```
:::

:::erro-comum Apagar de verdade no endereçamento aberto
Se você esvazia a posição de uma chave removida, buscas por chaves que passaram por ali na sondagem param cedo e
dizem "não está". Marque a posição como **removida** (uma lápide): a busca continua, a inserção pode reaproveitar.
:::

:::quiz
Tabela de m = 7 com sondagem linear, h(k) = k mod 7, vazia. Inserimos 3, 10 e 17. Em que posição fica o 17?
- [ ] 3
- [ ] 4
- [x] 5
- [ ] 6
---
Os três têm `h = 3`. O 3 fica na 3, o 10 tenta 3 (ocupada) e fica na 4, o 17 tenta 3 e 4 e fica na 5.
:::

## Fator de carga e rehash

Com endereçamento aberto, o número esperado de tentativas numa busca sem sucesso é ≈ 1/(1 − α): 2 com α = 0,5,
10 com α = 0,9. Por isso a tabela **dobra** (e reinsere tudo) quando α passa de um limite. Como no vetor dinâmico, o
custo do rehash é amortizado: O(1) por inserção em média.

:::preveja
```c
#include <stdio.h>

int main(void) {
    int t[11], m = 11, chaves[] = {22, 33, 44, 5}, total = 0;
    for (int i = 0; i < m; i++) t[i] = -1;
    for (int j = 0; j < 4; j++) {
        int p = chaves[j] % m, tentativas = 1;
        while (t[p] != -1) { p = (p + 1) % m; tentativas++; }
        t[p] = chaves[j];
        total += tentativas;
    }
    printf("%d\n", total);
    return 0;
}
```
```saida
7
```
:::

:::nota Quando não usar
A tabela de dispersão não guarda ordem: "o menor maior que x" ou "listar em ordem" pedem uma árvore de busca
(tópicos 17 e 18). E o pior caso é O(n) por operação, se todas as chaves colidirem.
:::

:::comparacao Python e C#
Python: `dict` e `set` usam endereçamento aberto; as chaves precisam ser imutáveis (`hash()`). C#: `Dictionary` e
`HashSet` usam encadeamento; tipos próprios como chave precisam de `GetHashCode` e `Equals` coerentes (ou um
`record`, que já gera os dois).
:::
