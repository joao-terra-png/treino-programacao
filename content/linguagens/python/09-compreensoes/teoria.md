Uma **compreensão** cria uma lista (ou dicionário, ou conjunto) a partir de outra sequência numa
linha só. É o jeito "pythônico" de escrever o padrão *laço + append*.

## Compreensão de lista

As duas formas abaixo fazem a mesma coisa:

:::executar
```python
quadrados = []
for x in range(1, 6):
    quadrados.append(x * x)
print(quadrados)

quadrados = [x * x for x in range(1, 6)]
print(quadrados)
```
:::

A forma geral é `[expressão for variável in sequência if condição]` — o `if` é opcional e
**filtra** os elementos.

:::preveja
```python
nums = [3, -1, 4, -1, 5, -9]
print([n for n in nums if n > 0])
print([abs(n) for n in nums])
print([n * 2 for n in nums if n % 2 != 0])
```
```saida
[3, 4, 5]
[3, 1, 4, 1, 5, 9]
[6, -2, -2, 10, -18]
```
:::

## `if/else` na expressão

Para **transformar** com uma condição (e não filtrar), o `if/else` vai na expressão, antes do `for`:

:::executar
```python
notas = [8.0, 4.5, 6.0, 3.0]
print(["ok" if n >= 6 else "rec" for n in notas])
```
:::

:::erro-comum Trocar a posição do `if`
`[x for x in v if x > 0 else 0]` é erro de sintaxe. Filtro (`if` sozinho) vai **depois** do `for`;
escolha entre dois valores (`if ... else ...`) vai **antes** do `for`.
:::

## Dicionário e conjunto

:::executar
```python
palavras = ["sol", "lua", "estrela", "sol"]
tamanhos = {p: len(p) for p in palavras}
iniciais = {p[0] for p in palavras}
print(tamanhos)
print(sorted(iniciais))
```
:::

## Laços aninhados

Dá para ter mais de um `for`; eles se aninham da esquerda para a direita.

:::lacuna
Complete para gerar todos os pares `(i, j)` com `i < j`, de 0 a 2.
```python
pares = [(i, j) for i in range(3) [[for]] j in range(3) [[if]] i < j]
print(pares)
```
```saida
[(0, 1), (0, 2), (1, 2)]
```
:::

## Expressões geradoras

Com parênteses no lugar dos colchetes você tem uma **expressão geradora**: ela produz os valores
um por vez, sem montar a lista inteira na memória. Ótima para passar direto a `sum`, `max`, `any`, `all`:

:::executar
```python
print(sum(x * x for x in range(1, 1001)))
print(any(c.isdigit() for c in "senha123"))
print(all(n % 2 == 0 for n in [2, 4, 7]))
```
:::

:::quiz
Qual expressão produz `[0, 2, 4, 6, 8]`?
- [x] `[x for x in range(10) if x % 2 == 0]`
- [x] `[2 * x for x in range(5)]`
- [ ] `[x if x % 2 == 0 for x in range(10)]`
- [x] `list(range(0, 10, 2))`
---
As três marcadas funcionam. A terceira opção é erro de sintaxe: um `if` antes do `for` precisa de `else`.
:::

:::comparacao C
C não tem compreensões: o mesmo resultado exige um laço explícito e um vetor já alocado.
```c
int quadrados[5];
for (int i = 0; i < 5; i++) quadrados[i] = (i + 1) * (i + 1);
```
:::

:::nota Legibilidade primeiro
Se a compreensão não cabe numa linha ou tem mais de dois `for`, um laço comum costuma ser mais
fácil de ler. Compreensão é para transformar ou filtrar; não use só para chamar funções com
efeito (como `print`).
:::
