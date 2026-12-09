Como ter certeza de que um laço está **certo** para toda entrada, e não só para as que testamos? Com um
**invariante de laço**: uma afirmação sobre as variáveis que é verdadeira antes de cada volta. A prova tem três
partes (parecida com a indução):

1. **Inicialização** — o invariante vale antes da primeira volta.
2. **Manutenção** — se vale antes de uma volta, continua valendo depois dela.
3. **Término** — o laço termina, e o invariante junto com a condição de parada dá o resultado desejado.

## Exemplo: o maior elemento

```c
int maior = v[0];
for (int i = 1; i < n; i++)
    if (v[i] > maior) maior = v[i];
```

**Invariante**: no começo da volta com índice `i`, `maior` é o maior de `v[0..i−1]`.

- Inicialização: com `i = 1`, `maior = v[0]`, o maior de `v[0..0]`. ✓
- Manutenção: se `maior` é o maior de `v[0..i−1]`, depois de comparar com `v[i]` ele é o maior de `v[0..i]`. ✓
- Término: o laço para com `i = n`; o invariante diz que `maior` é o maior de `v[0..n−1]` — o vetor todo. ✓

:::visualizar maior-elemento
Pause em qualquer passo e confira: `maior` é sempre o maior da parte já percorrida.
:::

## Exemplo: insertion sort

**Invariante**: no começo da volta `i`, `v[0..i−1]` contém os mesmos elementos que estavam lá no início, agora
**em ordem**. No término (`i = n`), o vetor todo está ordenado.

:::visualizar insertion-sort
A parte esquerda (já percorrida) está sempre ordenada — mas não necessariamente com os valores finais: um
elemento menor que chegar depois ainda vai entrar no meio dela.
:::

:::quiz
Qual é um invariante do laço externo do **selection sort** (a passada `i` coloca o menor de `v[i..n−1]` em `v[i]`)?
- [ ] `v[0..i−1]` está ordenado (só isso)
- [x] `v[0..i−1]` está ordenado e contém os `i` menores elementos do vetor
- [ ] `v[i..n−1]` está ordenado
---
"Ordenado" sozinho também vale no insertion sort; o selection garante mais: os `i` primeiros já são os `i` menores,
nas posições finais.
:::

## Exemplo: divisão por subtrações

```c
int q = 0, r = a;            /* invariante: a == q * b + r  e  r >= 0 */
while (r >= b) {
    r = r - b;
    q = q + 1;
}
/* término: a == q * b + r  e  0 <= r < b  →  q é o quociente e r o resto */
```

A manutenção é uma conta: `q·b + r = (q + 1)·b + (r − b)`. E o laço termina porque `r` diminui a cada volta.

:::preveja
O `assert` confere o invariante a cada volta: se ele falhasse, o programa pararia. O que este programa escreve?
```c
#include <stdio.h>
#include <assert.h>

int main(void) {
    int a = 23, b = 5, q = 0, r = a;
    while (r >= b) {
        assert(a == q * b + r);
        r -= b;
        q++;
    }
    printf("%d %d\n", q, r);
    return 0;
}
```
```saida
4 3
```
:::

:::erro-comum Invariante que não ajuda no término
"`i` está entre 0 e n" é verdade em quase todo laço, mas não prova nada sobre o resultado. Um bom invariante,
junto com a condição de parada, **implica** o que o algoritmo promete.
:::

:::quiz
Na busca binária (`ini`, `fim`, vetor ordenado), qual é o invariante que garante que ela não "perde" o valor?
- [ ] `ini < fim`
- [x] se `x` está no vetor, então está em `v[ini..fim]`
- [ ] `meio` é sempre o índice de `x`
---
Cada volta descarta só a metade onde `x` **não pode** estar. Quando `ini > fim` o trecho está vazio, e pelo
invariante `x` não está no vetor.
:::
