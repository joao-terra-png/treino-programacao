Uma função **recursiva** chama a si mesma para resolver uma versão menor do mesmo problema.
Toda recursão precisa de duas partes:

1. **caso base**: uma entrada pequena o bastante para responder direto, sem recursão;
2. **passo recursivo**: resolve o problema usando a resposta de um problema menor.

## O exemplo clássico: fatorial

n! = n × (n − 1)!, e 0! = 1.

:::executar
```python
def fatorial(n):
    if n == 0:              # caso base
        return 1
    return n * fatorial(n - 1)   # passo recursivo

print(fatorial(5))
print(fatorial(30))
```
:::

## A pilha de chamadas

Cada chamada fica "esperando" a de baixo terminar. Os `print` mostram a ida e a volta:

:::preveja
```python
def conta(n):
    if n == 0:
        print("base")
        return
    print("desce", n)
    conta(n - 1)
    print("sobe", n)

conta(2)
```
```saida
desce 2
desce 1
base
sobe 1
sobe 2
```
:::

:::erro-comum Esquecer o caso base (ou nunca chegar nele)
Sem caso base, a função se chama para sempre até estourar o limite de chamadas:
`RecursionError: maximum recursion depth exceeded`. Confira se cada chamada fica **mais perto**
do caso base (por exemplo, `n - 1` e não `n + 1`).
:::

:::executar erro
```python
def infinita(n):
    return infinita(n + 1)

infinita(0)
```
:::

## Recursão com listas e strings

Muitos problemas se dividem em "o primeiro elemento" e "o resto":

:::lacuna
Complete a soma recursiva de uma lista.
```python
def soma(v):
    if [[not v|len(v) == 0]]:
        return 0
    return v[0] + soma(v[[[1:]]])

print(soma([4, 8, 15, 16, 23, 42]))
```
```saida
108
```
:::

## Memoização

A Fibonacci "ingênua" recalcula os mesmos valores milhares de vezes: `fib(30)` faz mais de um
milhão de chamadas. Guardando os resultados já calculados (**memoização**), cada valor é
calculado uma vez só. O `functools.cache` faz isso automaticamente:

:::executar
```python
from functools import cache

chamadas = 0

def fib(n):
    global chamadas
    chamadas += 1
    return n if n < 2 else fib(n - 1) + fib(n - 2)

@cache
def fib_rapida(n):
    return n if n < 2 else fib_rapida(n - 1) + fib_rapida(n - 2)

print(fib(20), "com", chamadas, "chamadas")
print(fib_rapida(200))
```
:::

:::quiz
Quantas vezes `f` é chamada ao executar `f(4)`?
```python
def f(n):
    if n <= 1:
        return 1
    return f(n - 1) + f(n - 2)
```
- [ ] 4
- [ ] 5
- [x] 9
- [ ] 16
---
f(4) chama f(3) e f(2); f(3) chama f(2) e f(1); cada f(2) chama f(1) e f(0).
Contando: 1 (f4) + 5 (árvore de f3) + 3 (árvore de f2) = 9.
:::

:::comparacao C
Em C, a recursão funciona do mesmo jeito, e o estouro aparece como *stack overflow*:
```c
long fatorial(int n) {
    if (n == 0) return 1;
    return n * fatorial(n - 1);
}
```
Mas `fatorial(30)` estoura o `long` (64 bits). Em Python, o `int` cresce o quanto precisar.
:::

:::nota Limite de profundidade
O Python limita a profundidade da recursão (cerca de 1000 chamadas, ajustável com
`sys.setrecursionlimit`). Para percorrer listas muito grandes, prefira um laço.
:::
