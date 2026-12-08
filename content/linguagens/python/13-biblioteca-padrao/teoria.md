Python vem "com as baterias incluídas": a **biblioteca padrão** tem módulos prontos para matemática,
contagem, combinações, datas, sorteios e muito mais. Para usar, basta `import`.

## Importando

:::executar
```python
import math
from math import sqrt, pi
import random as rd

print(math.floor(2.7), math.ceil(2.1), sqrt(16), round(pi, 4))
print(math.gcd(12, 18), math.factorial(5), math.isqrt(50))
```
:::

- `import math` → use `math.sqrt(...)`;
- `from math import sqrt` → use só `sqrt(...)`;
- `import random as rd` → um apelido.

:::erro-comum Dar a um arquivo seu o nome de um módulo
Se você criar `random.py` ou `math.py` na sua pasta, o `import` carrega o **seu** arquivo em vez do
módulo da biblioteca, e aparecem erros estranhos como `AttributeError: module 'random' has no attribute 'randint'`.
:::

## `collections`: `Counter`, `defaultdict` e `deque`

:::executar
```python
from collections import Counter, defaultdict, deque

c = Counter("abracadabra")
print(c.most_common(2))

grupos = defaultdict(list)          # chave nova começa como lista vazia
for palavra in ["ana", "bia", "alan", "beto", "caio"]:
    grupos[palavra[0]].append(palavra)
print(dict(grupos))

fila = deque([1, 2, 3])
fila.appendleft(0)
fila.append(4)
print(fila.popleft(), fila.pop(), fila)
```
:::

`deque` é uma fila de duas pontas: inserir e remover no começo é rápido (numa lista, `pop(0)`
percorre a lista toda).

## `itertools`: combinações e permutações

:::preveja
```python
from itertools import combinations, permutations, product

print(list(combinations("abc", 2)))
print(len(list(permutations(range(4)))))
print(["".join(p) for p in product("01", repeat=2)])
```
```saida
[('a', 'b'), ('a', 'c'), ('b', 'c')]
24
['00', '01', '10', '11']
```
:::

## `datetime`: datas e horas

:::executar
```python
from datetime import date, timedelta

inicio = date(2026, 3, 9)
fim = date(2026, 7, 4)
print((fim - inicio).days, "dias de semestre")
print(inicio + timedelta(weeks=2))
print(inicio.strftime("%d/%m/%Y"), inicio.weekday())  # 0 = segunda-feira
```
:::

## `random`: sorteios

:::executar
```python
import random

random.seed(42)          # mesma semente => mesma sequência (bom para testes)
print(random.randint(1, 6), random.choice(["pedra", "papel", "tesoura"]))
v = list(range(10))
random.shuffle(v)
print(v, random.sample(v, 3))
```
:::

:::quiz
Qual módulo e função contam as ocorrências de cada elemento de uma lista em uma linha?
- [ ] `itertools.count(lista)`
- [x] `collections.Counter(lista)`
- [ ] `math.count(lista)`
---
`Counter` é um dicionário especializado em contagem e ainda tem `most_common(n)`.
`itertools.count` é um contador infinito (0, 1, 2, …), outra coisa.
:::

:::lacuna
Complete para ordenar os alunos pela nota (maior primeiro) usando `operator.itemgetter`.
```python
from operator import itemgetter

alunos = [("ana", 7), ("bia", 9), ("caio", 8)]
for nome, nota in sorted(alunos, key=[[itemgetter]](1), reverse=[[True]]):
    print(nome, nota)
```
```saida
bia 9
caio 8
ana 7
```
:::

:::comparacao C
A biblioteca padrão de C é bem menor: `<math.h>` (`sqrt`, `pow`), `<stdlib.h>` (`rand`, `qsort`),
`<string.h>`, `<time.h>`. Estruturas como fila, dicionário e contador você implementa à mão.
:::

:::nota Onde procurar
A documentação oficial (docs.python.org/pt-br/3/library) lista todos os módulos. Outros muito úteis:
`statistics` (média, mediana, desvio), `bisect` (busca binária), `heapq` (fila de prioridade),
`fractions`, `decimal`, `string` e `re` (expressões regulares).
:::
