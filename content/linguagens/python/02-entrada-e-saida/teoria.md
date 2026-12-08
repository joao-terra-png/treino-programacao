Quase todo exercício segue o mesmo roteiro: **ler** a entrada, **processar** e **imprimir** a saída.
Aqui você aprende a ler e a escrever exatamente no formato pedido.

## Lendo com `input()`

`input()` lê **uma linha** da entrada e devolve uma `str` (sem o `\n` do final).
Cada chamada lê a próxima linha.

:::executar
Mude a entrada abaixo do código e rode de novo.
```python
nome = input()
idade = int(input())
print("Olá,", nome)
print("Ano que vem você terá", idade + 1, "anos")
```
```entrada
Ana
19
```
:::

:::erro-comum Esquecer de converter
`input()` sempre devolve texto. `idade = input()` seguido de `idade + 1` dá `TypeError`.
Converta logo na leitura: `int(input())` ou `float(input())`.
:::

## Vários valores na mesma linha: `split()`

`linha.split()` quebra a linha nos espaços e devolve uma **lista** de textos. Para converter todos
de uma vez, use `map`:

:::executar
```python
a, b = map(int, input().split())
print(a + b)
numeros = list(map(int, input().split()))
print(numeros, sum(numeros))
```
```entrada
3 4
10 20 30 40
```
:::

`split(",")` quebra em outro separador (aqui, a vírgula).

## Escrevendo com `print()`

`print` separa os argumentos com um espaço e termina com uma quebra de linha. Os parâmetros
`sep` e `end` mudam isso.

:::preveja
```python
print("a", "b", "c")
print("a", "b", "c", sep="-")
print("sem quebra", end=" | ")
print("fim")
```
```saida
a b c
a-b-c
sem quebra | fim
```
:::

## f-strings e casas decimais

Uma **f-string** começa com `f` e aceita expressões entre chaves. Depois de `:` vem o formato:
`.2f` = duas casas decimais, `5d` = inteiro em 5 colunas, `05d` = com zeros à esquerda.

:::executar
```python
preco = 7.5
qtd = 3
print(f"{qtd} itens de R$ {preco:.2f} = R$ {qtd * preco:.2f}")
print(f"[{42:5d}] [{42:05d}] [{3.14159:.3f}]")
```
:::

:::quiz
O que `print(f"{2/3:.2f}")` imprime?
- [ ] `0.66`
- [x] `0.67`
- [ ] `0.666`
---
O formato `.2f` **arredonda** para duas casas: 0,666… vira `0.67`. Para truncar, seria preciso
fazer a conta antes (por exemplo, `int(x * 100) / 100`).
:::

:::comparacao C
Em C, a leitura e a escrita formatada usam `scanf` e `printf` com o tipo no formato:
```c
int a, b;
scanf("%d %d", &a, &b);
printf("%.2f\n", (double) a / b);
```
A f-string do Python faz o papel do `printf`, e `split()` + `map` o do `scanf`.
:::

:::lacuna
Leia dois números reais na mesma linha e imprima a soma com uma casa decimal.
```python
x, y = map([[float]], input().[[split()]])
print(f"{x + y:[[.1f]]}")
```
```entrada
1.25 2.5
```
```saida
3.8
```
:::

:::nota Separador decimal
Python usa **ponto** como separador decimal, na entrada e na saída. Os exercícios seguem essa
convenção: `3.5`, não `3,5`.
:::
