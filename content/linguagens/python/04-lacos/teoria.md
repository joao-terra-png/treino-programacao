Laços repetem um bloco de código. Python tem dois: `while` (repete **enquanto** uma condição for
verdadeira) e `for` (repete **para cada** elemento de uma sequência).

## `while`

:::executar
```python
n = 1
while n <= 5:
    print(n)
    n += 1      # o mesmo que n = n + 1
print("acabou, n =", n)
```
:::

:::erro-comum Laço infinito
Se nada dentro do `while` muda a condição, ele nunca termina. Aqui o site encerra o programa
depois do tempo limite; no seu PC, aperte Ctrl+C. Confira sempre se a variável da condição muda.
:::

## `for` e `range`

`range(n)` gera `0, 1, …, n-1`. `range(a, b)` vai de `a` até `b-1`, e `range(a, b, passo)` pula de
`passo` em `passo` (que pode ser negativo).

:::preveja
```python
for i in range(3):
    print(i, end=" ")
print()
for i in range(2, 10, 3):
    print(i, end=" ")
print()
for i in range(5, 0, -2):
    print(i, end=" ")
```
```saida
0 1 2
2 5 8
5 3 1
```
:::

O `for` também percorre textos (letra por letra) e listas (elemento por elemento):

:::executar
```python
for letra in "UFSCar":
    print(letra)
```
:::

## Acumuladores e contadores

Um padrão muito comum: começar uma variável **antes** do laço e atualizá-la **dentro** dele.

:::executar
Lê `n` e depois `n` números, um por linha; imprime a soma e quantos são positivos.
```python
n = int(input())
soma = 0
positivos = 0
for _ in range(n):
    x = int(input())
    soma += x
    if x > 0:
        positivos += 1
print("soma:", soma)
print("positivos:", positivos)
```
```entrada
4
3
-1
10
0
```
:::

O nome `_` indica que a variável do laço não é usada.

## `break` e `continue`

`break` sai do laço na hora; `continue` pula para a próxima volta.

:::preveja
```python
for i in range(1, 10):
    if i % 2 == 0:
        continue
    if i > 6:
        break
    print(i)
```
```saida
1
3
5
```
:::

:::quiz
Quantas vezes `print` é chamado?
```python
i = 10
while i > 0:
    print(i)
    i -= 3
```
- [ ] 3
- [x] 4
- [ ] 10
- [ ] infinitas
---
`i` vale 10, 7, 4 e 1 (quatro impressões); depois vira -2 e a condição `i > 0` fica falsa.
:::

:::lacuna
Complete para calcular o fatorial de 5 (5! = 120).
```python
fat = [[1]]
for i in range(1, [[6]]):
    fat [[*=]] i
print(fat)
```
```saida
120
```
:::

:::comparacao C
O `for` de C tem três partes (início; condição; passo). O `for i in range(0, n, 2)` do Python é:
```c
for (int i = 0; i < n; i += 2) {
    printf("%d\n", i);
}
```
Python não tem `i++`: use `i += 1`.
:::

:::nota Lendo até o fim da entrada
Quando a quantidade de linhas não é informada, use `sys.stdin`: `for linha in sys.stdin:` lê
linha por linha até acabar (depois de `import sys`).
:::
