**Programação dinâmica** (PD) resolve problemas cujos subproblemas **se repetem**: cada um é resolvido uma vez e a
resposta fica numa tabela. Funciona quando há:

- **subestrutura ótima**: a solução ótima é feita de soluções ótimas de subproblemas;
- **subproblemas sobrepostos**: os mesmos aparecem muitas vezes (senão, é divisão e conquista).

Receita:

1. **Estado**: o que identifica um subproblema? (`dp[v]` = menor número de moedas para `v`.)
2. **Transição**: como um estado depende de estados menores? (`dp[v] = 1 + min(dp[v − c])`.)
3. **Casos base** (`dp[0] = 0`) e a **ordem** de preenchimento (de `v` pequeno para grande).
4. **Resposta**: qual célula (ou máximo de células) responde à pergunta?

Duas formas de implementar: **de cima para baixo** (recursão + memoização, como o `fib` do tópico 13) ou **de baixo
para cima** (laços preenchendo a tabela). A segunda não usa a pilha e costuma ser mais rápida.

## Troco

:::visualizar troco
Cada célula `dp[v]` olha as células `dp[v − c]` de cada moeda. Compare com o guloso.
```entrada
1 3 4
6
programação dinâmica
```
:::

:::preveja
Quantas maneiras há de formar 10 com moedas 1, 2 e 5 (a ordem não importa)?
```c
#include <stdio.h>

int main(void) {
    int moedas[] = {1, 2, 5}, formas[11] = {1};
    for (int i = 0; i < 3; i++)
        for (int v = moedas[i]; v <= 10; v++)
            formas[v] += formas[v - moedas[i]];
    printf("%d\n", formas[10]);
    return 0;
}
```
```saida
10
```
:::

## Mochila 0/1

`n` itens com peso e valor, capacidade `W`, cada item no máximo uma vez. Estado: `dp[i][c]` = melhor valor usando
os `i` primeiros itens com capacidade `c`. Transição: ou o item `i` fica de fora (`dp[i − 1][c]`), ou entra, se
couber (`dp[i − 1][c − p] + v`). O(n·W) — pseudo-polinomial: depende do **valor** de W, não do tamanho da entrada.

:::visualizar mochila
A tabela é preenchida célula a célula. No fim, voltando pela tabela, aparecem os itens escolhidos.
```entrada
7 1:1 3:4 4:5 5:7
```
:::

Com um vetor só, percorra `c` de **W para baixo**: assim `dp[c − p]` ainda é o valor da linha anterior e o item não
é usado duas vezes.

:::quiz
Itens (peso:valor) 2:3, 3:4, 4:5, 5:6 e capacidade 5. Qual o melhor valor?
- [ ] 6
- [x] 7
- [ ] 8
- [ ] 9
---
2:3 + 3:4 = peso 5, valor 7. O item 5:6 sozinho dá 6; 4:5 não cabe com nenhum outro.
:::

## Maior subsequência comum (LCS)

Estado: `dp[i][j]` = LCS dos `i` primeiros caracteres de `a` com os `j` primeiros de `b`. Se `a[i − 1] = b[j − 1]`,
a diagonal + 1; senão, o maior entre cima e esquerda. O(|a|·|b|). É a base do `diff` e da comparação de DNA.

:::visualizar lcs
As letras iguais estão marcadas no caminho de volta.
```entrada
ABCBDAB BDCABA
```
:::

:::lacuna
Distância de edição (inserir, apagar, trocar):
```c
for (int i = 0; i <= n; i++) dp[i][0] = [[i]];
for (int j = 0; j <= m; j++) dp[0][j] = [[j]];
for (int i = 1; i <= n; i++)
    for (int j = 1; j <= m; j++)
        dp[i][j] = min3(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
                        dp[i - 1][j - 1] + (a[i - 1] [[!=]] b[j - 1]));
```
:::

:::erro-comum Ordem de preenchimento errada
Cada célula só pode ler células **já calculadas**. Na mochila com um vetor, percorrer `c` de baixo para cima lê
valores da linha atual — o mesmo item entra várias vezes (vira a mochila ilimitada).
:::

:::erro-comum Estado que não diz tudo
Se a transição precisa de uma informação que o estado não guarda ("quais itens já usei?"), o estado está pequeno
demais. Às vezes basta uma dimensão a mais (`dp[i][c]` em vez de `dp[c]`).
:::

:::complexidade n nlogn n2 2n
Fibonacci, troco e LCS passam de exponencial (recursão ingênua) para polinomial.
:::

:::comparacao Python e C#
Python: `@functools.cache` transforma a recursão em PD de cima para baixo com uma linha (cuidado com o limite de
recursão). C#: tabelas `new long[n + 1, W + 1]` e laços; `Array.Fill` para iniciar com "infinito".
:::
