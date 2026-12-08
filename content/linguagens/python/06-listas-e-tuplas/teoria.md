Uma **lista** guarda vários valores em ordem, e pode crescer, diminuir e mudar.
Uma **tupla** também guarda valores em ordem, mas não muda depois de criada.

## Criando e acessando

Os índices começam em **0**. Índices negativos contam do fim: `-1` é o último.

:::executar
```python
notas = [7.5, 9.0, 6.0, 8.5]
print(notas[0], notas[-1])
print(len(notas))
notas[2] = 6.5           # listas podem mudar
print(notas)
print(sum(notas) / len(notas))
```
:::

:::erro-comum `IndexError`
Numa lista de 4 elementos, os índices válidos vão de 0 a 3 (ou de -4 a -1). `notas[4]` dá
`IndexError: list index out of range`. Use `len(lista)` para saber o tamanho.
:::

## Fatias

`lista[inicio:fim]` pega do `inicio` até `fim - 1`; `lista[::passo]` pula elementos. Cada parte
é opcional. A fatia é uma **lista nova**.

:::preveja
```python
v = [10, 20, 30, 40, 50]
print(v[1:3])
print(v[:2])
print(v[3:])
print(v[::-1])
```
```saida
[20, 30]
[10, 20]
[40, 50]
[50, 40, 30, 20, 10]
```
:::

## Métodos úteis

| Método | O que faz |
|---|---|
| `append(x)` | põe `x` no fim |
| `insert(i, x)` | põe `x` na posição `i` |
| `pop()` / `pop(i)` | remove e devolve o último (ou o da posição `i`) |
| `remove(x)` | remove a primeira ocorrência de `x` |
| `sort()` | ordena a própria lista (`sorted(lista)` devolve uma nova) |
| `index(x)`, `count(x)` | posição de `x`, quantas vezes `x` aparece |

`x in lista` testa se `x` está na lista; `min`, `max` e `sum` funcionam direto.

:::executar
```python
pilha = []
for x in [3, 1, 4, 1, 5]:
    pilha.append(x)
print(pilha, pilha.count(1), 4 in pilha)
print(pilha.pop(), pilha)
pilha.sort()
print(pilha, sorted(pilha, reverse=True))
```
:::

## Percorrendo com índice: `enumerate`

:::executar
```python
frutas = ["maçã", "banana", "uva"]
for i, fruta in enumerate(frutas, start=1):
    print(i, fruta)
```
:::

## Referências: cuidado ao copiar

`b = a` **não** copia a lista: os dois nomes apontam para a mesma lista. Para copiar, use
`a.copy()` ou `a[:]`.

:::quiz
O que é impresso?
```python
a = [1, 2, 3]
b = a
b.append(4)
print(a)
```
- [ ] `[1, 2, 3]`
- [x] `[1, 2, 3, 4]`
- [ ] dá erro
---
`b = a` faz `b` apontar para **a mesma** lista. Mudar por um nome muda o que o outro vê.
:::

## Tuplas e desempacotamento

Tuplas usam parênteses (ou só vírgulas). Servem para valores que andam juntos, como um ponto `(x, y)`.

:::lacuna
Complete para trocar os valores das variáveis sem usar uma terceira.
```python
a, b = 1, 2
a, b = [[b, a|b,a]]
print(a, b)
```
```saida
2 1
```
:::

:::comparacao C
Em C, um vetor tem tamanho fixo, guarda um único tipo e não sabe o próprio tamanho:
```c
double notas[4] = {7.5, 9.0, 6.0, 8.5};
int n = sizeof(notas) / sizeof(notas[0]);
```
Acessar `notas[4]` em C não dá erro: lê lixo da memória (ou derruba o programa).
:::

## Matrizes: listas de listas

:::executar
```python
m = [[1, 2, 3],
     [4, 5, 6]]
print(m[1][2])
for linha in m:
    print(*linha)
```
:::

:::erro-comum `[[0] * 3] * 2`
Essa expressão cria uma lista com **a mesma** linha repetida: mudar `m[0][0]` muda as duas
linhas. Crie cada linha separadamente: `[[0] * 3 for _ in range(2)]`.
:::
